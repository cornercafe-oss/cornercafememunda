import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CircleHelp,
  Edit2,
  Eye,
  FolderKanban,
  FolderPlus,
  House,
  Image as ImageIcon,
  Images,
  LogOut,
  Plus,
  Search,
  Trash2,
  Utensils,
} from 'lucide-react';
import { Brand } from '../components/Brand';
import { formatMenuPrice } from '../lib/formatPrice';
import { usesSizePrices } from '../lib/menuPricing';
import { toSafeHttpsImageUrl } from '../lib/security';
import type { HeroSlide, MenuCategory, MenuItem, SlidePlacement } from '../types';

type Props = {
  menu: MenuItem[];
  categories: MenuCategory[];
  heroSlides: HeroSlide[];
  storySlides: HeroSlide[];
  pendingToggleIds: Record<string, boolean>;
  pendingCategoryIds: Record<string, boolean>;
  pendingHeroIds: Record<string, boolean>;
  onBack: () => void;
  onSignOut: () => void;
  onAddDish: () => void;
  onEditDish: (item: MenuItem) => void;
  onToggleAvailability: (item: MenuItem) => void;
  onRemoveDish: (item: MenuItem) => void;
  onAddCategory: () => void;
  onEditCategory: (category: MenuCategory) => void;
  onToggleCategoryActive: (category: MenuCategory) => void;
  onDeleteCategory: (category: MenuCategory) => void;
  onAddSlide: (placement: SlidePlacement) => void;
  onEditHeroSlide: (slide: HeroSlide) => void;
  onToggleHeroActive: (slide: HeroSlide) => void;
  onDeleteHeroSlide: (slide: HeroSlide) => void;
};

export function AdminPage({
  menu,
  categories,
  heroSlides,
  storySlides,
  pendingToggleIds,
  pendingCategoryIds,
  pendingHeroIds,
  onBack,
  onSignOut,
  onAddDish,
  onEditDish,
  onToggleAvailability,
  onRemoveDish,
  onAddCategory,
  onEditCategory,
  onToggleCategoryActive,
  onDeleteCategory,
  onAddSlide,
  onEditHeroSlide,
  onToggleHeroActive,
  onDeleteHeroSlide,
}: Props) {
  const [tab, setTab] = useState<'dishes' | 'categories' | 'banners' | 'story'>('dishes');
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');

  const visibleDishes = useMemo(
    () =>
      menu.filter((item) => {
        const matchesCat = categoryFilter === 'ALL' || item.categoryId === categoryFilter;
        const term = query.trim().toLocaleLowerCase();
        const matchesQuery =
          !term || `${item.name} ${item.category}`.toLocaleLowerCase().includes(term);
        return matchesCat && matchesQuery;
      }),
    [menu, categoryFilter, query],
  );

  const visibleCategories = useMemo(
    () =>
      categories.filter((cat) => {
        const term = query.trim().toLocaleLowerCase();
        return !term || `${cat.name} ${cat.description}`.toLocaleLowerCase().includes(term);
      }),
    [categories, query],
  );

  const activeSlideCollection = tab === 'story' ? storySlides : heroSlides;

  const visibleSlides = useMemo(
    () =>
      activeSlideCollection.filter((slide) => {
        const term = query.trim().toLocaleLowerCase();
        return !term || slide.title.toLocaleLowerCase().includes(term);
      }),
    [activeSlideCollection, query],
  );

  const dishCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const item of menu) {
      counts.set(item.categoryId, (counts.get(item.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [menu]);

  const availableCount = menu.filter((item) => item.isActive && item.available).length;
  const activeCount = menu.filter((item) => item.isActive).length;

  return (
    <div className="admin-shell" id="top">
      <aside className="admin-sidebar">
        <Brand variant="admin" />
        <div className="workspace-label">WORKSPACE</div>
        <button
          className={`sidebar-link${tab === 'dishes' ? ' active' : ''}`}
          onClick={() => setTab('dishes')}
        >
          <Utensils size={17} />
          Menu dishes
          <span className="sidebar-count">{menu.length}</span>
        </button>
        <button
          className={`sidebar-link${tab === 'categories' ? ' active' : ''}`}
          onClick={() => setTab('categories')}
        >
          <FolderKanban size={17} />
          Categories
          <span className="sidebar-count">{categories.length}</span>
        </button>
        <button
          className={`sidebar-link${tab === 'banners' ? ' active' : ''}`}
          onClick={() => setTab('banners')}
        >
          <ImageIcon size={17} />
          Hero banners
          <span className="sidebar-count">{heroSlides.length}</span>
        </button>
        <button
          className={`sidebar-link${tab === 'story' ? ' active' : ''}`}
          onClick={() => setTab('story')}
        >
          <Images size={17} />
          Story Line
          <span className="sidebar-count">{storySlides.length}</span>
        </button>
        <button className="sidebar-link" onClick={onBack}>
          <House size={17} />
          Customer preview
        </button>
        <div className="sidebar-bottom">
          <div className="help-icon">
            <CircleHelp size={17} />
          </div>
          <b>Live InsForge sync</b>
          <p>Changes save directly to your database and update the customer menu.</p>
          <button onClick={onBack}>
            Back to customer view <ArrowLeft size={14} />
          </button>
        </div>
      </aside>

      <main className="admin-main">
        <header className="admin-topbar">
          <div className="admin-breadcrumb">
            <span>Workspace</span>
            <span className="breadcrumb-slash">/</span>
            <b>
              {tab === 'dishes'
                ? 'Menu management'
                : tab === 'categories'
                  ? 'Categories'
                  : tab === 'story'
                    ? 'Story Line'
                    : 'Hero banners'}
            </b>
          </div>
          <div className="admin-top-actions">
            <button className="button-secondary signout-button" onClick={onSignOut}>
              <LogOut size={15} />
              Sign out
            </button>
            <button className="button-secondary preview-button" onClick={onBack}>
              <Eye size={15} />
              View customer menu
            </button>
            <button className="mobile-back" onClick={onBack} aria-label="Return to customer menu">
              <ArrowLeft size={18} />
            </button>
          </div>
        </header>

        <div className="admin-content">
          <div className="admin-title-row">
            <div>
              <div className="eyebrow">YOUR CAFE, YOUR MENU</div>
              <h1>
                {tab === 'dishes'
                  ? 'Menu management'
                  : tab === 'categories'
                    ? 'Category management'
                    : tab === 'story'
                      ? 'Story Line showcase'
                      : 'Hero banners & offers'}
              </h1>
              <p>
                {tab === 'dishes'
                  ? 'Keep your dishes, photos, prices, and stock up to date.'
                  : tab === 'categories'
                    ? 'Organize menu categories, display order, and visibility.'
                    : tab === 'story'
                      ? 'Manage food photos shown in the bottom Story Line carousel.'
                      : 'Add offer posters or cafe photos to the 3-second homepage slideshow.'}
              </p>
            </div>
            <div className="admin-title-actions">
              {tab === 'banners' || tab === 'story' ? (
                <button
                  className="button-primary add-dish-button"
                  onClick={() => onAddSlide(tab === 'story' ? 'story' : 'hero')}
                >
                  <Plus size={17} />
                  {tab === 'story' ? 'Add food photo' : 'Add banner'}
                </button>
              ) : (
                <>
                  <button
                    className="button-secondary add-category-button"
                    onClick={onAddCategory}
                    aria-label="Create a category"
                    title="Create a category"
                  >
                    <FolderPlus size={16} />
                    <span>Add category</span>
                  </button>
                  <button className="button-primary add-dish-button" onClick={onAddDish}>
                    <Plus size={17} />
                    Add a dish
                  </button>
                </>
              )}
            </div>
          </div>

          <div className="admin-mobile-tabs" role="tablist" aria-label="Admin sections">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'dishes'}
              className={`category-pill${tab === 'dishes' ? ' active' : ''}`}
              onClick={() => setTab('dishes')}
            >
              Dishes ({menu.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'categories'}
              className={`category-pill${tab === 'categories' ? ' active' : ''}`}
              onClick={() => setTab('categories')}
            >
              Categories ({categories.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'banners'}
              className={`category-pill${tab === 'banners' ? ' active' : ''}`}
              onClick={() => setTab('banners')}
            >
              Banners ({heroSlides.length})
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'story'}
              className={`category-pill${tab === 'story' ? ' active' : ''}`}
              onClick={() => setTab('story')}
            >
              Story Line ({storySlides.length})
            </button>
          </div>

          <div className="admin-stats">
            <article className="stat-card">
              <div className="stat-icon olive">
                <Utensils size={18} />
              </div>
              <div>
                <span>Active dishes</span>
                <strong>{activeCount}</strong>
              </div>
              <span className="stat-note">
                Across {categories.filter((c) => c.isActive).length} active categories
              </span>
            </article>
            <article className="stat-card">
              <div className="stat-icon green">
                <Check size={18} />
              </div>
              <div>
                <span>Available now</span>
                <strong>{availableCount}</strong>
              </div>
              <span className="stat-note">{activeCount - availableCount} marked sold out</span>
            </article>
          </div>

          {tab === 'dishes' ? (
            <section className="menu-manager">
              <div className="manager-heading">
                <div>
                  <h2>Your dishes</h2>
                  <p>Update prices, photos, and stock availability.</p>
                </div>
                <span className="manager-updated">
                  <span />
                  Synced with InsForge
                </span>
              </div>

              <div className="manager-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search dishes"
                    aria-label="Search dishes"
                  />
                </label>
                <select
                  className="admin-category-filter"
                  aria-label="Filter dishes by category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                >
                  <option value="ALL">All categories</option>
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                      {!cat.isActive ? ' (Hidden)' : ''}
                    </option>
                  ))}
                </select>
                <span className="results-count">
                  {visibleDishes.length} {visibleDishes.length === 1 ? 'dish' : 'dishes'}
                </span>
              </div>

              <div className="table-scroll">
                <table className="menu-table">
                  <thead>
                    <tr>
                      <th scope="col">DISH</th>
                      <th scope="col">CATEGORY</th>
                      <th scope="col">PRICE</th>
                      <th scope="col">AVAILABILITY</th>
                      <th scope="col" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {visibleDishes.map((item) => {
                      const toggling = Boolean(pendingToggleIds[item.id]);
                      const safeImageUrl = toSafeHttpsImageUrl(item.imageUrl);
                      return (
                        <tr key={item.id} className={!item.isActive ? 'row-inactive' : undefined}>
                          <td>
                            <div className="table-dish">
                              {safeImageUrl ? (
                                <img src={safeImageUrl} alt="" loading="lazy" />
                              ) : (
                                <div className="table-dish-placeholder" aria-hidden="true">
                                  <Utensils size={14} />
                                </div>
                              )}
                              <div>
                                <strong>
                                  {item.name}
                                  {!item.isActive && <span className="inactive-tag">Hidden</span>}
                                </strong>
                                <span>{item.description || 'Freshly made to order.'}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="table-category">{item.category}</span>
                          </td>
                          <td>
                            {usesSizePrices(item.category) && item.sizePrices ? (
                              <div
                                className="table-size-prices"
                                aria-label="Full, half and quarter prices"
                              >
                                <span>
                                  F <b>{formatMenuPrice(item.sizePrices.full)}</b>
                                </span>
                                <span>
                                  H <b>{formatMenuPrice(item.sizePrices.half)}</b>
                                </span>
                                <span>
                                  Q <b>{formatMenuPrice(item.sizePrices.quarter)}</b>
                                </span>
                              </div>
                            ) : (
                              <strong
                                className={`table-price${item.price === 0 ? ' price-pending' : ''}`}
                              >
                                {formatMenuPrice(item.price, 'Set price')}
                              </strong>
                            )}
                          </td>
                          <td>
                            <button
                              className={`availability-switch${item.available ? ' is-on' : ''}`}
                              onClick={() => onToggleAvailability(item)}
                              disabled={toggling}
                              role="switch"
                              aria-checked={item.available}
                              aria-label={`${item.available ? 'Mark' : 'Make'} ${item.name} ${item.available ? 'sold out' : 'available'}`}
                            >
                              <span className="switch-track">
                                <span />
                              </span>
                              <span>
                                {toggling ? 'Saving…' : item.available ? 'Available' : 'Sold out'}
                              </span>
                            </button>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="row-action"
                                onClick={() => onEditDish(item)}
                                aria-label={`Edit ${item.name}`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                className="row-action row-delete"
                                onClick={() => onRemoveDish(item)}
                                aria-label={`Remove or deactivate ${item.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!visibleDishes.length && (
                <div className="admin-empty">
                  <span>
                    <Search size={20} />
                  </span>
                  <h3>No dishes match that filter</h3>
                  <p>Try another search or clear your filters.</p>
                  <button
                    onClick={() => {
                      setQuery('');
                      setCategoryFilter('ALL');
                    }}
                  >
                    Clear filters
                  </button>
                </div>
              )}

              <div className="manager-footer">
                <span>
                  Showing {visibleDishes.length} of {menu.length} menu items
                </span>
              </div>
            </section>
          ) : tab === 'categories' ? (
            <section className="menu-manager">
              <div className="manager-heading">
                <div>
                  <h2>Categories</h2>
                  <p>Deactivating a category hides its dishes without deleting them.</p>
                </div>
                <span className="manager-updated">
                  <span />
                  Ordered by display_order
                </span>
              </div>

              <div className="manager-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Search categories"
                    aria-label="Search categories"
                  />
                </label>
                <span className="results-count">
                  {visibleCategories.length}{' '}
                  {visibleCategories.length === 1 ? 'category' : 'categories'}
                </span>
              </div>

              <div className="table-scroll">
                <table className="menu-table">
                  <thead>
                    <tr>
                      <th scope="col">CATEGORY</th>
                      <th scope="col">ORDER</th>
                      <th scope="col">DISHES</th>
                      <th scope="col">STATUS</th>
                      <th scope="col" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {visibleCategories.map((cat) => {
                      const count = dishCountByCategory.get(cat.id) ?? 0;
                      const busy = Boolean(pendingCategoryIds[cat.id]);
                      return (
                        <tr key={cat.id} className={!cat.isActive ? 'row-inactive' : undefined}>
                          <td>
                            <div className="table-dish">
                              <div>
                                <strong>{cat.name}</strong>
                                <span>{cat.description || `/${cat.slug}`}</span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="table-category">#{cat.displayOrder}</span>
                          </td>
                          <td>
                            <strong className="table-price">
                              {count} {count === 1 ? 'dish' : 'dishes'}
                            </strong>
                          </td>
                          <td>
                            <button
                              className={`availability-switch${cat.isActive ? ' is-on' : ''}`}
                              onClick={() => onToggleCategoryActive(cat)}
                              disabled={busy}
                              role="switch"
                              aria-checked={cat.isActive}
                              aria-label={`${cat.isActive ? 'Hide' : 'Activate'} ${cat.name}`}
                            >
                              <span className="switch-track">
                                <span />
                              </span>
                              <span>{busy ? 'Saving…' : cat.isActive ? 'Active' : 'Hidden'}</span>
                            </button>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="row-action"
                                onClick={() => onEditCategory(cat)}
                                aria-label={`Edit ${cat.name}`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                className="row-action row-delete"
                                onClick={() => onDeleteCategory(cat)}
                                aria-label={`Delete ${cat.name}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!visibleCategories.length && (
                <div className="admin-empty">
                  <span>
                    <Search size={20} />
                  </span>
                  <h3>No categories match that search</h3>
                  <p>Try another name or clear your search.</p>
                  <button onClick={() => setQuery('')}>Clear search</button>
                </div>
              )}
            </section>
          ) : (
            <section className="menu-manager">
              <div className="manager-heading">
                <div>
                  <h2>{tab === 'story' ? 'Story Line food slides' : 'Hero slideshow banners'}</h2>
                  <p>
                    {tab === 'story'
                      ? 'Add, reorder, hide, or remove food item photos shown below the menu.'
                      : 'Add offer posters or photos; hide or delete them anytime an offer ends.'}
                  </p>
                </div>
                <span className="manager-updated">
                  <span />
                  Changes every 3 seconds
                </span>
              </div>

              <div className="manager-toolbar">
                <label className="admin-search">
                  <Search size={17} />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={tab === 'story' ? 'Search Story Line photos' : 'Search banners'}
                    aria-label={tab === 'story' ? 'Search Story Line photos' : 'Search banners'}
                  />
                </label>
                <span className="results-count">
                  {visibleSlides.length}{' '}
                  {tab === 'story'
                    ? visibleSlides.length === 1
                      ? 'photo'
                      : 'photos'
                    : visibleSlides.length === 1
                      ? 'banner'
                      : 'banners'}
                </span>
              </div>

              <div className="table-scroll">
                <table className="menu-table">
                  <thead>
                    <tr>
                      <th scope="col">{tab === 'story' ? 'FOOD PHOTO' : 'BANNER'}</th>
                      <th scope="col">ORDER</th>
                      <th scope="col">DISPLAY</th>
                      <th scope="col">STATUS</th>
                      <th scope="col" aria-label="Actions" />
                    </tr>
                  </thead>
                  <tbody>
                    {visibleSlides.map((slide) => {
                      const busy = Boolean(pendingHeroIds[slide.id]);
                      const safeUrl = toSafeHttpsImageUrl(slide.imageUrl);
                      return (
                        <tr key={slide.id} className={!slide.isActive ? 'row-inactive' : undefined}>
                          <td>
                            <div className="table-dish">
                              {safeUrl ? (
                                <img src={safeUrl} alt="" loading="lazy" />
                              ) : (
                                <div className="table-dish-placeholder" aria-hidden="true">
                                  <ImageIcon size={14} />
                                </div>
                              )}
                              <div>
                                <strong>
                                  {slide.title}
                                  {!slide.isActive && <span className="inactive-tag">Hidden</span>}
                                </strong>
                                <span>
                                  {tab === 'story'
                                    ? 'Story Line food showcase'
                                    : 'Homepage hero slideshow'}
                                </span>
                              </div>
                            </div>
                          </td>
                          <td>
                            <span className="table-category">#{slide.displayOrder}</span>
                          </td>
                          <td>
                            <strong className="table-price">3s cycle</strong>
                          </td>
                          <td>
                            <button
                              className={`availability-switch${slide.isActive ? ' is-on' : ''}`}
                              onClick={() => onToggleHeroActive(slide)}
                              disabled={busy}
                              role="switch"
                              aria-checked={slide.isActive}
                              aria-label={`${slide.isActive ? 'Hide' : 'Show'} ${slide.title}`}
                            >
                              <span className="switch-track">
                                <span />
                              </span>
                              <span>{busy ? 'Saving…' : slide.isActive ? 'Active' : 'Hidden'}</span>
                            </button>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button
                                className="row-action"
                                onClick={() => onEditHeroSlide(slide)}
                                aria-label={`Edit ${slide.title}`}
                              >
                                <Edit2 size={15} />
                              </button>
                              <button
                                className="row-action row-delete"
                                onClick={() => onDeleteHeroSlide(slide)}
                                aria-label={`Remove ${slide.title}`}
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {!visibleSlides.length && (
                <div className="admin-empty">
                  <span>
                    <ImageIcon size={20} />
                  </span>
                  <h3>{tab === 'story' ? 'No Story Line photos found' : 'No banners found'}</h3>
                  <p>
                    {tab === 'story'
                      ? 'Add food item photos to showcase in the Story Line carousel.'
                      : 'Add an offer image or cafe photo to display in the homepage slideshow.'}
                  </p>
                  {query ? (
                    <button onClick={() => setQuery('')}>Clear search</button>
                  ) : (
                    <button onClick={() => onAddSlide(tab === 'story' ? 'story' : 'hero')}>
                      {tab === 'story' ? 'Add food photo' : 'Add banner'}
                    </button>
                  )}
                </div>
              )}
            </section>
          )}

          <div className="admin-footnote">
            <CircleHelp size={16} />
            <span>Menu updates are saved to InsForge and reflected live on the customer menu.</span>
            <button onClick={onBack}>
              Preview menu <ArrowLeft size={14} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
