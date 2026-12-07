import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MenuPage } from './pages/MenuPage';
import { Toast } from './components/Toast';
import { isAuthExpiredError, toSafeAdminError } from './lib/security';
import {
  restoreAdminSession,
  signInAdmin,
  signOutAdmin,
  type AdminUser,
} from './services/authService';
import {
  createCategory,
  deleteCategory,
  setCategoryActive,
  updateCategory,
} from './services/categoryService';
import {
  createHeroSlide,
  deleteHeroSlide,
  fetchHeroSlides,
  setHeroSlideActive,
  updateHeroSlide,
} from './services/heroSlideService';
import {
  createMenuItem,
  deleteMenuItem,
  fetchCatalog,
  fetchPublicMenuBundle,
  setMenuItemActive,
  setMenuItemAvailability,
  subscribeToMenuChanges,
  updateMenuItem,
} from './services/menuService';

const AdminPage = lazy(() =>
  import('./pages/AdminPage').then((module) => ({ default: module.AdminPage })),
);
const AdminLoginDialog = lazy(() =>
  import('./components/AdminLoginDialog').then((module) => ({ default: module.AdminLoginDialog })),
);
const CategoryDialog = lazy(() =>
  import('./components/CategoryDialog').then((module) => ({ default: module.CategoryDialog })),
);
const ConfirmDialog = lazy(() =>
  import('./components/ConfirmDialog').then((module) => ({ default: module.ConfirmDialog })),
);
const HeroSlideDialog = lazy(() =>
  import('./components/HeroSlideDialog').then((module) => ({ default: module.HeroSlideDialog })),
);
const MenuItemDialog = lazy(() =>
  import('./components/MenuItemDialog').then((module) => ({ default: module.MenuItemDialog })),
);
import type {
  CategoryDraft,
  HeroSlide,
  HeroSlideDraft,
  MenuCategory,
  MenuItem,
  MenuItemDraft,
  SlidePlacement,
} from './types';

function isAdminPath(): boolean {
  return typeof window !== 'undefined' && window.location.pathname.replace(/\/+$/, '') === '/admin';
}

export default function App() {
  const [menu, setMenu] = useState<MenuItem[]>([]);
  const [categories, setCategories] = useState<MenuCategory[]>([]);
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [view, setView] = useState<'customer' | 'admin'>(() =>
    isAdminPath() ? 'admin' : 'customer',
  );
  const [adminUser, setAdminUser] = useState<AdminUser | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);

  const [editingDish, setEditingDish] = useState<MenuItem | null | undefined>(undefined);
  const [editingCategory, setEditingCategory] = useState<MenuCategory | null | undefined>(
    undefined,
  );
  const [editingHeroSlide, setEditingHeroSlide] = useState<
    { slide: HeroSlide | null; placement: SlidePlacement } | undefined
  >(undefined);
  const [confirmState, setConfirmState] = useState<{
    title: string;
    description: string;
    actions: {
      label: string;
      tone: 'secondary' | 'danger' | 'primary';
      run: () => Promise<void>;
    }[];
  } | null>(null);

  const [pendingToggleIds, setPendingToggleIds] = useState<Record<string, boolean>>({});
  const [pendingCategoryIds, setPendingCategoryIds] = useState<Record<string, boolean>>({});
  const [pendingHeroIds, setPendingHeroIds] = useState<Record<string, boolean>>({});

  const [toast, setToast] = useState('');
  const [toastError, setToastError] = useState(false);
  const activeModalRef = useRef<'dish' | 'category' | 'hero' | 'confirm' | 'login' | null>(null);

  const notify = useCallback((message: string, error = false) => {
    setToast(message);
    setToastError(error);
    window.setTimeout(() => setToast(''), 3200);
  }, []);

  const pushModalHistory = useCallback(
    (modal: 'dish' | 'category' | 'hero' | 'confirm' | 'login') => {
      if (window.location.protocol === 'file:') return;
      if (activeModalRef.current === modal) return;
      activeModalRef.current = modal;
      window.history.pushState({ ...window.history.state, modal }, '', window.location.href);
    },
    [],
  );

  const popModalHistory = useCallback(
    (modal: 'dish' | 'category' | 'hero' | 'confirm' | 'login') => {
      if (window.location.protocol === 'file:') return;
      if (activeModalRef.current === modal) {
        activeModalRef.current = null;
        window.history.back();
      }
    },
    [],
  );

  const navigateTo = useCallback((nextView: 'customer' | 'admin') => {
    setView(nextView);
    const targetPath = nextView === 'admin' ? '/admin' : '/';
    if (window.location.pathname !== targetPath && window.location.protocol !== 'file:') {
      window.history.pushState({ view: nextView }, '', targetPath);
    }
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const openModal = activeModalRef.current;
      if (openModal) {
        activeModalRef.current = null;
        setConfirmState(null);
        setEditingDish(undefined);
        setEditingCategory(undefined);
        setEditingHeroSlide(undefined);
        setLoginOpen(false);
        if (openModal === 'login' && !adminUser && isAdminPath()) {
          navigateTo('customer');
        }
        return;
      }

      const wantsAdmin = isAdminPath();
      if (wantsAdmin) {
        setView('admin');
        if (authReady && !adminUser) {
          setLoginOpen(true);
          pushModalHistory('login');
        }
      } else {
        setView('customer');
        setLoginOpen(false);
      }
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [adminUser, authReady, navigateTo, pushModalHistory]);

  useEffect(() => {
    let active = true;
    restoreAdminSession()
      .then((user) => {
        if (!active) return;
        setAdminUser(user);
        if (!user && isAdminPath()) {
          setLoginOpen(true);
          pushModalHistory('login');
        }
      })
      .catch(() => {
        if (!active) return;
        setAdminUser(null);
        if (isAdminPath()) {
          setLoginOpen(true);
          pushModalHistory('login');
        }
      })
      .finally(() => {
        if (active) setAuthReady(true);
      });
    return () => {
      active = false;
    };
  }, [pushModalHistory]);

  const refreshCatalog = useCallback(
    async (
      options: { showLoading?: boolean; includeInactive?: boolean; version?: string } = {},
    ) => {
      if (options.showLoading) {
        setLoading(true);
        setLoadError(null);
      }
      try {
        if (options.includeInactive) {
          const [result, slides] = await Promise.all([
            fetchCatalog({ includeInactive: true }),
            fetchHeroSlides({ includeInactive: true }),
          ]);
          setCategories(result.categories);
          setMenu(result.menu);
          setHeroSlides(slides);
        } else {
          const bundle = await fetchPublicMenuBundle({ version: options.version });
          setCategories(bundle.categories);
          setMenu(bundle.menu);
          setHeroSlides(bundle.heroSlides);
        }
        setLoadError(null);
      } catch {
        setLoadError('Unable to load the menu right now. Please try again in a moment.');
      } finally {
        if (options.showLoading) setLoading(false);
      }
    },
    [],
  );

  const includeInactive = view === 'admin' && Boolean(adminUser);
  const awaitingAdminAuth = view === 'admin' && !authReady;

  useEffect(() => {
    if (awaitingAdminAuth) return;
    void refreshCatalog({ showLoading: true, includeInactive });
  }, [awaitingAdminAuth, includeInactive, refreshCatalog]);

  useEffect(() => {
    if (awaitingAdminAuth) return;
    return subscribeToMenuChanges((version) => {
      void refreshCatalog({ includeInactive, version });
    });
  }, [awaitingAdminAuth, includeInactive, refreshCatalog]);

  const openAdmin = () => {
    if (!authReady) return;
    if (adminUser) {
      navigateTo('admin');
    } else {
      setLoginOpen(true);
      pushModalHistory('login');
    }
  };

  const handleCloseLogin = () => {
    setLoginOpen(false);
    popModalHistory('login');
    if (view === 'admin' && !adminUser) {
      navigateTo('customer');
    }
  };

  const handleAdminLogin = async (email: string, password: string) => {
    const user = await signInAdmin(email, password);
    setAdminUser(user);
    setLoginOpen(false);
    if (activeModalRef.current === 'login' && window.location.protocol !== 'file:') {
      activeModalRef.current = null;
      setView('admin');
      window.history.replaceState({ view: 'admin' }, '', '/admin');
    } else {
      navigateTo('admin');
    }
    notify('Signed in to menu management.');
  };

  const openDishDialog = (item: MenuItem | null) => {
    setEditingDish(item);
    pushModalHistory('dish');
  };

  const closeDishDialog = () => {
    setEditingDish(undefined);
    popModalHistory('dish');
  };

  const openCategoryDialog = (category: MenuCategory | null) => {
    setEditingCategory(category);
    pushModalHistory('category');
  };

  const closeCategoryDialog = () => {
    setEditingCategory(undefined);
    popModalHistory('category');
  };

  const openHeroDialog = (slide: HeroSlide | null, placement: SlidePlacement = 'hero') => {
    setEditingHeroSlide({ slide, placement: slide?.placement ?? placement });
    pushModalHistory('hero');
  };

  const closeHeroDialog = () => {
    setEditingHeroSlide(undefined);
    popModalHistory('hero');
  };

  const closeConfirmDialog = () => {
    setConfirmState(null);
    popModalHistory('confirm');
  };

  const handleAdminLogout = async () => {
    try {
      await signOutAdmin();
      setAdminUser(null);
      navigateTo('customer');
      notify('Signed out.');
    } catch {
      notify('Could not sign out. Try again.', true);
    }
  };

  const handleSaveDish = async (draft: MenuItemDraft) => {
    const chosenCategory = categories.find((cat) => cat.id === draft.categoryId);
    const categoryName = chosenCategory?.name ?? draft.category;
    if (editingDish) {
      await updateMenuItem(editingDish, draft, categoryName);
      notify('Dish updated.');
    } else {
      await createMenuItem(draft, categoryName);
      notify('Dish added to the menu.');
    }
    closeDishDialog();
    await refreshCatalog({ includeInactive: true });
  };

  const handleToggleAvailability = async (target: MenuItem) => {
    if (pendingToggleIds[target.id]) return;
    setPendingToggleIds((prev) => ({ ...prev, [target.id]: true }));
    const nextAvailable = !target.available;
    try {
      await setMenuItemAvailability(target.id, nextAvailable);
      setMenu((prev) =>
        prev.map((item) => (item.id === target.id ? { ...item, available: nextAvailable } : item)),
      );
      notify(`${target.name} marked ${nextAvailable ? 'available' : 'sold out'}.`);
    } catch (reason) {
      if (isAuthExpiredError(reason)) {
        setAdminUser(null);
        setLoginOpen(true);
        pushModalHistory('login');
      }
      notify(toSafeAdminError(reason, 'Could not update availability.'), true);
    } finally {
      setPendingToggleIds((prev) => {
        const next = { ...prev };
        delete next[target.id];
        return next;
      });
    }
  };

  const handleRemoveDish = (target: MenuItem) => {
    const toggleActiveLabel = target.isActive
      ? 'Deactivate (hide from menu)'
      : 'Reactivate on menu';
    setConfirmState({
      title: `Manage "${target.name}"`,
      description: target.isActive
        ? 'Deactivating hides this dish from customers without losing its data, or you can permanently delete it and its stored photo.'
        : 'Reactivate this dish on the customer menu, or permanently delete it and its stored photo.',
      actions: [
        {
          label: toggleActiveLabel,
          tone: 'secondary',
          run: async () => {
            await setMenuItemActive(target.id, !target.isActive);
            await refreshCatalog({ includeInactive: true });
            notify(
              target.isActive
                ? `${target.name} hidden from customer menu.`
                : `${target.name} restored to customer menu.`,
            );
          },
        },
        {
          label: 'Delete permanently',
          tone: 'danger',
          run: async () => {
            await deleteMenuItem(target);
            await refreshCatalog({ includeInactive: true });
            notify(`${target.name} permanently deleted.`);
          },
        },
      ],
    });
    pushModalHistory('confirm');
  };

  const handleSaveCategory = async (draft: CategoryDraft) => {
    if (editingCategory) {
      await updateCategory(editingCategory.id, draft);
      notify('Category updated.');
    } else {
      await createCategory(draft);
      notify('Category created. You can now assign dishes to it.');
    }
    closeCategoryDialog();
    await refreshCatalog({ includeInactive: true });
  };

  const handleToggleCategoryActive = async (cat: MenuCategory) => {
    if (pendingCategoryIds[cat.id]) return;
    setPendingCategoryIds((prev) => ({ ...prev, [cat.id]: true }));
    try {
      await setCategoryActive(cat.id, !cat.isActive);
      await refreshCatalog({ includeInactive: true });
      notify(
        !cat.isActive
          ? `${cat.name} activated on customer menu.`
          : `${cat.name} hidden (dishes preserved).`,
      );
    } catch (reason) {
      if (isAuthExpiredError(reason)) {
        setAdminUser(null);
        setLoginOpen(true);
        pushModalHistory('login');
      }
      notify(toSafeAdminError(reason, 'Could not update category.'), true);
    } finally {
      setPendingCategoryIds((prev) => {
        const next = { ...prev };
        delete next[cat.id];
        return next;
      });
    }
  };

  const handleDeleteCategory = (cat: MenuCategory) => {
    const dishCount = menu.filter((item) => item.categoryId === cat.id).length;
    setConfirmState({
      title: `Delete "${cat.name}"?`,
      description:
        dishCount > 0
          ? `This category currently contains ${dishCount} ${dishCount === 1 ? 'dish' : 'dishes'}. Move or delete those dishes first, or hide the category instead.`
          : 'This will permanently remove the empty category.',
      actions: [
        ...(cat.isActive
          ? [
              {
                label: 'Hide category',
                tone: 'secondary' as const,
                run: async () => {
                  await setCategoryActive(cat.id, false);
                  await refreshCatalog({ includeInactive: true });
                  notify(`${cat.name} hidden (dishes preserved).`);
                },
              },
            ]
          : []),
        ...(dishCount === 0
          ? [
              {
                label: 'Delete category',
                tone: 'danger' as const,
                run: async () => {
                  await deleteCategory(cat.id);
                  await refreshCatalog({ includeInactive: true });
                  notify(`${cat.name} deleted.`);
                },
              },
            ]
          : []),
      ],
    });
    pushModalHistory('confirm');
  };

  const handleSaveHeroSlide = async (draft: HeroSlideDraft) => {
    const existing = editingHeroSlide?.slide ?? null;
    const isStory = (existing?.placement ?? draft.placement) === 'story';
    if (existing) {
      await updateHeroSlide(existing, draft);
      notify(isStory ? 'Story Line photo updated.' : 'Banner updated.');
    } else {
      await createHeroSlide(draft);
      notify(
        isStory ? 'Food photo added to Story Line.' : 'Offer banner added to homepage slideshow.',
      );
    }
    closeHeroDialog();
    await refreshCatalog({ includeInactive: true });
  };

  const handleToggleHeroActive = async (slide: HeroSlide) => {
    if (pendingHeroIds[slide.id]) return;
    setPendingHeroIds((prev) => ({ ...prev, [slide.id]: true }));
    const targetName = slide.placement === 'story' ? 'Story Line' : 'the homepage';
    try {
      await setHeroSlideActive(slide.id, !slide.isActive);
      await refreshCatalog({ includeInactive: true });
      notify(
        !slide.isActive
          ? `${slide.title} is now visible in ${targetName}.`
          : `${slide.title} hidden from ${targetName}.`,
      );
    } catch (reason) {
      if (isAuthExpiredError(reason)) {
        setAdminUser(null);
        setLoginOpen(true);
        pushModalHistory('login');
      }
      notify(toSafeAdminError(reason, 'Could not update slide.'), true);
    } finally {
      setPendingHeroIds((prev) => {
        const next = { ...prev };
        delete next[slide.id];
        return next;
      });
    }
  };

  const handleDeleteHeroSlide = (slide: HeroSlide) => {
    const isStory = slide.placement === 'story';
    setConfirmState({
      title: `Remove "${slide.title}"?`,
      description: isStory
        ? 'You can hide this food photo from Story Line temporarily, or permanently delete it.'
        : 'You can hide this banner temporarily and bring it back later, or permanently delete it and its uploaded photo.',
      actions: [
        ...(slide.isActive
          ? [
              {
                label: isStory ? 'Hide photo' : 'Hide banner',
                tone: 'secondary' as const,
                run: async () => {
                  await setHeroSlideActive(slide.id, false);
                  await refreshCatalog({ includeInactive: true });
                  notify(
                    isStory
                      ? `${slide.title} hidden from Story Line.`
                      : `${slide.title} hidden from homepage.`,
                  );
                },
              },
            ]
          : []),
        {
          label: 'Delete permanently',
          tone: 'danger' as const,
          run: async () => {
            await deleteHeroSlide(slide);
            await refreshCatalog({ includeInactive: true });
            notify(`${slide.title} permanently deleted.`);
          },
        },
      ],
    });
    pushModalHistory('confirm');
  };

  const bannerSlides = useMemo(
    () => heroSlides.filter((slide) => slide.placement === 'hero'),
    [heroSlides],
  );
  const storySlides = useMemo(
    () => heroSlides.filter((slide) => slide.placement === 'story'),
    [heroSlides],
  );

  const showAdminDashboard = view === 'admin' && Boolean(adminUser);
  const adminLoadingFallback = (
    <div className="admin-shell admin-restore-shell" aria-busy="true">
      <div className="admin-restore-card">Loading menu management…</div>
    </div>
  );

  return (
    <>
      {awaitingAdminAuth ? (
        adminLoadingFallback
      ) : showAdminDashboard ? (
        <Suspense fallback={adminLoadingFallback}>
          <AdminPage
            menu={menu}
            categories={categories}
            heroSlides={bannerSlides}
            storySlides={storySlides}
            pendingToggleIds={pendingToggleIds}
            pendingCategoryIds={pendingCategoryIds}
            pendingHeroIds={pendingHeroIds}
            onBack={() => navigateTo('customer')}
            onSignOut={handleAdminLogout}
            onAddDish={() => openDishDialog(null)}
            onEditDish={openDishDialog}
            onToggleAvailability={handleToggleAvailability}
            onRemoveDish={handleRemoveDish}
            onAddCategory={() => openCategoryDialog(null)}
            onEditCategory={openCategoryDialog}
            onToggleCategoryActive={handleToggleCategoryActive}
            onDeleteCategory={handleDeleteCategory}
            onAddSlide={(placement) => openHeroDialog(null, placement)}
            onEditHeroSlide={(slide) => openHeroDialog(slide, slide.placement)}
            onToggleHeroActive={handleToggleHeroActive}
            onDeleteHeroSlide={handleDeleteHeroSlide}
          />
        </Suspense>
      ) : (
        <MenuPage
          menu={menu}
          categories={categories}
          heroSlides={bannerSlides}
          storySlides={storySlides}
          loading={loading}
          error={loadError}
          onRetry={() => void refreshCatalog({ showLoading: true, includeInactive: false })}
          onManage={openAdmin}
        />
      )}

      {showAdminDashboard && editingDish !== undefined && (
        <Suspense fallback={null}>
          <MenuItemDialog
            item={editingDish}
            categories={categories}
            defaultOrder={menu.length}
            onClose={closeDishDialog}
            onSave={handleSaveDish}
          />
        </Suspense>
      )}

      {showAdminDashboard && editingCategory !== undefined && (
        <Suspense fallback={null}>
          <CategoryDialog
            category={editingCategory}
            categories={categories}
            defaultOrder={categories.length}
            onClose={closeCategoryDialog}
            onSave={handleSaveCategory}
          />
        </Suspense>
      )}

      {showAdminDashboard && editingHeroSlide !== undefined && (
        <Suspense fallback={null}>
          <HeroSlideDialog
            slide={editingHeroSlide.slide}
            placement={editingHeroSlide.placement}
            defaultOrder={
              editingHeroSlide.placement === 'story' ? storySlides.length : bannerSlides.length
            }
            onClose={closeHeroDialog}
            onSave={handleSaveHeroSlide}
          />
        </Suspense>
      )}

      {showAdminDashboard && confirmState && (
        <Suspense fallback={null}>
          <ConfirmDialog
            title={confirmState.title}
            description={confirmState.description}
            actions={confirmState.actions}
            onClose={closeConfirmDialog}
          />
        </Suspense>
      )}

      {loginOpen && (
        <Suspense fallback={null}>
          <AdminLoginDialog onClose={handleCloseLogin} onLogin={handleAdminLogin} />
        </Suspense>
      )}
      <Toast message={toast} error={toastError} />
    </>
  );
}
