import { insforge, isInsForgeConfigured } from '../lib/insforge';
import { toSafeHttpsImageUrl } from '../lib/security';
import type { MenuCategory, MenuItem, MenuItemDraft } from '../types';
import type { DatabaseMenuItem } from '../types/database.types';
import { fetchCategories } from './categoryService';
import { deleteMenuImage, uploadMenuImage } from './storageService';

const ITEM_COLUMNS = 'id, category_id, slug, name, description, price, size_prices, vegetarian, image_url, image_key, is_available, is_active, display_order';
const MENU_REALTIME_CHANNEL = 'menu:public';

function toMenuItem(row: DatabaseMenuItem, categoryName: string): MenuItem {
  return {
    id: row.id,
    categoryId: row.category_id,
    category: categoryName,
    slug: row.slug,
    name: row.name,
    price: Number(row.price),
    ...(row.size_prices ? { sizePrices: row.size_prices } : {}),
    description: row.description ?? '',
    imageUrl: toSafeHttpsImageUrl(row.image_url),
    imageKey: row.image_key,
    available: row.is_available,
    isActive: row.is_active,
    displayOrder: row.display_order,
    vegetarian: row.vegetarian,
  };
}

function normalizeDisplayOrder(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(10000, Math.max(0, Math.trunc(value)));
}

function validateItemDraft(draft: MenuItemDraft) {
  const name = draft.name.trim();
  if (!name) throw new Error('Enter a dish name.');
  if (name.length > 80) throw new Error('Dish name must be 80 characters or fewer.');
  if (!draft.categoryId) throw new Error('Choose a category.');
  if (draft.description.trim().length > 500) {
    throw new Error('Description must be 500 characters or fewer.');
  }
  if (!Number.isFinite(draft.price) || draft.price < 0 || draft.price > 100000) {
    throw new Error('Price must be between 0 and 100,000.');
  }
  if (draft.sizePrices) {
    const { full, half, quarter } = draft.sizePrices;
    if (![full, half, quarter].every((value) => Number.isFinite(value) && value >= 0 && value <= 100000)) {
      throw new Error('All serving-size prices must be between 0 and 100,000.');
    }
  }
}

export async function fetchCatalog(options: { includeInactive?: boolean } = {}): Promise<{
  categories: MenuCategory[];
  menu: MenuItem[];
}> {
  if (!isInsForgeConfigured()) {
    throw new Error('InsForge environment variables are not configured.');
  }

  const categoriesPromise = fetchCategories(options);
  let itemsQuery = insforge.database
    .from('menu_items')
    .select(ITEM_COLUMNS)
    .order('display_order', { ascending: true })
    .order('name', { ascending: true })
    .limit(500);

  if (!options.includeInactive) {
    itemsQuery = itemsQuery.eq('is_active', true);
  }

  const [categories, itemsResult] = await Promise.all([categoriesPromise, itemsQuery]);
  if (itemsResult.error) throw new Error(itemsResult.error.message);

  const categoryById = new Map(categories.map((category) => [category.id, category]));
  const rawItems = (itemsResult.data ?? []) as DatabaseMenuItem[];

  const menu = rawItems
    .filter((row) => options.includeInactive || categoryById.has(row.category_id))
    .map((row) => toMenuItem(row, categoryById.get(row.category_id)?.name ?? 'Uncategorized'))
    .sort((a, b) => {
      const catA = categoryById.get(a.categoryId)?.displayOrder ?? Number.MAX_SAFE_INTEGER;
      const catB = categoryById.get(b.categoryId)?.displayOrder ?? Number.MAX_SAFE_INTEGER;
      if (catA !== catB) return catA - catB;
      if (a.displayOrder !== b.displayOrder) return a.displayOrder - b.displayOrder;
      return a.name.localeCompare(b.name);
    });

  return { categories, menu };
}

export async function fetchItemsByCategory(categoryId: string, includeInactive = false): Promise<MenuItem[]> {
  const { categories, menu } = await fetchCatalog({ includeInactive });
  if (!categories.some((category) => category.id === categoryId)) return [];
  return menu.filter((item) => item.categoryId === categoryId);
}

export async function createMenuItem(draft: MenuItemDraft, categoryName: string): Promise<MenuItem> {
  validateItemDraft(draft);

  let uploaded: { url: string; key: string } | null = null;
  if (draft.imageFile) {
    uploaded = await uploadMenuImage(draft.imageFile);
  }

  const imageUrl = uploaded?.url ?? (toSafeHttpsImageUrl(draft.imageUrl) || null);
  const imageKey = uploaded?.key ?? draft.imageKey ?? null;

  const { data, error } = await insforge.database
    .from('menu_items')
    .insert([{
      category_id: draft.categoryId,
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      price: draft.price,
      size_prices: draft.sizePrices ?? null,
      vegetarian: draft.vegetarian,
      image_url: imageUrl,
      image_key: imageKey,
      is_available: draft.available,
      is_active: draft.isActive,
      display_order: normalizeDisplayOrder(draft.displayOrder),
    }])
    .select(ITEM_COLUMNS)
    .single();

  if (error || !data) {
    if (uploaded?.key) {
      await deleteMenuImage(uploaded.key).catch(() => {});
    }
    throw new Error(error?.message ?? 'Could not create dish.');
  }

  return toMenuItem(data as DatabaseMenuItem, categoryName);
}

export async function updateMenuItem(existing: MenuItem, draft: MenuItemDraft, categoryName: string): Promise<MenuItem> {
  validateItemDraft(draft);

  let uploaded: { url: string; key: string } | null = null;
  if (draft.imageFile) {
    uploaded = await uploadMenuImage(draft.imageFile);
  }

  const nextImageUrl = uploaded
    ? uploaded.url
    : draft.removeImage
      ? null
      : (toSafeHttpsImageUrl(draft.imageUrl) || null);

  const nextImageKey = uploaded
    ? uploaded.key
    : draft.removeImage
      ? null
      : existing.imageKey;

  const { data, error } = await insforge.database
    .from('menu_items')
    .update({
      category_id: draft.categoryId,
      name: draft.name.trim(),
      description: draft.description.trim() || null,
      price: draft.price,
      size_prices: draft.sizePrices ?? null,
      vegetarian: draft.vegetarian,
      image_url: nextImageUrl,
      image_key: nextImageKey,
      is_available: draft.available,
      is_active: draft.isActive,
      display_order: normalizeDisplayOrder(draft.displayOrder),
    })
    .eq('id', existing.id)
    .select(ITEM_COLUMNS)
    .single();

  if (error || !data) {
    if (uploaded?.key) {
      await deleteMenuImage(uploaded.key).catch(() => {});
    }
    throw new Error(error?.message ?? 'Could not update dish.');
  }

  const shouldRemoveOldImage = Boolean(existing.imageKey) && (Boolean(uploaded) || Boolean(draft.removeImage)) && existing.imageKey !== nextImageKey;
  if (shouldRemoveOldImage) {
    await deleteMenuImage(existing.imageKey).catch(() => {});
  }

  return toMenuItem(data as DatabaseMenuItem, categoryName);
}

export async function setMenuItemAvailability(id: string, isAvailable: boolean): Promise<void> {
  const { error } = await insforge.database
    .from('menu_items')
    .update({ is_available: isAvailable })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function setMenuItemActive(id: string, isActive: boolean): Promise<void> {
  const { error } = await insforge.database
    .from('menu_items')
    .update({ is_active: isActive })
    .eq('id', id);

  if (error) throw new Error(error.message);
}

export async function deleteMenuItem(item: MenuItem): Promise<void> {
  const { error } = await insforge.database
    .from('menu_items')
    .delete()
    .eq('id', item.id);

  if (error) throw new Error(error.message);

  if (item.imageKey) {
    await deleteMenuImage(item.imageKey).catch(() => {});
  }
}

export function subscribeToMenuChanges(onChange: () => void): () => void {
  if (!isInsForgeConfigured()) return () => {};

  let disposed = false;
  let debounceTimer: number | undefined;
  let lastFocusRefresh = 0;

  const scheduleRefresh = () => {
    if (disposed) return;
    window.clearTimeout(debounceTimer);
    debounceTimer = window.setTimeout(() => {
      if (!disposed) onChange();
    }, 250);
  };

  const handleMenuChanged = () => {
    scheduleRefresh();
  };

  const handleRealtimeError = () => {
    // Fallback focus/visibility revalidation keeps menu fresh if WebSocket is unavailable.
  };

  insforge.realtime.on('menu_changed', handleMenuChanged);
  insforge.realtime.on('connect_error', handleRealtimeError);
  insforge.realtime.on('error', handleRealtimeError);

  void insforge.realtime
    .connect()
    .then(() => (disposed ? null : insforge.realtime.subscribe(MENU_REALTIME_CHANNEL)))
    .catch(() => {});

  const handleFocusOrVisible = () => {
    if (disposed || document.visibilityState === 'hidden') return;
    const now = Date.now();
    if (now - lastFocusRefresh < 10_000) return;
    lastFocusRefresh = now;
    onChange();
  };

  window.addEventListener('focus', handleFocusOrVisible);
  document.addEventListener('visibilitychange', handleFocusOrVisible);

  return () => {
    disposed = true;
    window.clearTimeout(debounceTimer);
    window.removeEventListener('focus', handleFocusOrVisible);
    document.removeEventListener('visibilitychange', handleFocusOrVisible);
    insforge.realtime.off('menu_changed', handleMenuChanged);
    insforge.realtime.off('connect_error', handleRealtimeError);
    insforge.realtime.off('error', handleRealtimeError);
    insforge.realtime.unsubscribe(MENU_REALTIME_CHANNEL);
  };
}
