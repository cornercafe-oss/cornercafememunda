import { seedMenu } from '../data/menu';
import type { MenuItem } from '../types';

const STORAGE_KEY = 'corner-cafe-menu-v3';
const CATEGORIES_STORAGE_KEY = 'corner-cafe-categories-v1';
const JUICE_MIGRATION_KEY = 'corner-cafe-juice-seed-v1';
const SHAWARMA_MIGRATION_KEY = 'corner-cafe-shawarma-seed-v1';
const SIZE_PRICES_MIGRATION_KEY = 'corner-cafe-serving-size-prices-v2';
const NEW_JUICE_IDS = new Set([
  'sweet-lemon-juice',
  'orange-juice',
  'sapota-juice',
  'mint-lime',
  'lime-juice',
  'pineapple-lime',
]);
const NEW_SHAWARMA_IDS = new Set(['shawarma', 'plate-shawarma']);

export function readMenu(): MenuItem[] {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return seedMenu;
    const parsed: unknown = JSON.parse(stored);
    if (!Array.isArray(parsed)) return seedMenu;
    const storedMenu = parsed.filter(isMenuItem);
    const demoPrices = new Map(seedMenu.map(({ id, price }) => [id, price]));
    const menu = storedMenu.map((item) => {
      const demoPrice = demoPrices.get(item.id);
      return item.price === 0 && demoPrice ? { ...item, price: demoPrice } : item;
    });
    const juiceMigrationPending = localStorage.getItem(JUICE_MIGRATION_KEY) !== 'done';
    const shawarmaMigrationPending = localStorage.getItem(SHAWARMA_MIGRATION_KEY) !== 'done';
    const sizePriceMigrationPending = localStorage.getItem(SIZE_PRICES_MIGRATION_KEY) !== 'done';
    if (sizePriceMigrationPending) {
      const demoSizePrices = new Map(seedMenu.filter(({ sizePrices }) => sizePrices).map(({ id, sizePrices }) => [id, sizePrices!]));
      for (let index = 0; index < menu.length; index += 1) {
        const demoPrices = demoSizePrices.get(menu[index].id);
        if (demoPrices && !menu[index].sizePrices) menu[index] = { ...menu[index], sizePrices: demoPrices };
      }
    }
    if (juiceMigrationPending || shawarmaMigrationPending) {
      const existingIds = new Set(menu.map(({ id }) => id));
      const itemsToMigrate = new Set([
        ...(juiceMigrationPending ? NEW_JUICE_IDS : []),
        ...(shawarmaMigrationPending ? NEW_SHAWARMA_IDS : []),
      ]);
      menu.push(...seedMenu.filter(({ id }) => itemsToMigrate.has(id) && !existingIds.has(id)));
    }
    const menuChanged = menu.length !== storedMenu.length
      || menu.some((item, index) => JSON.stringify(item) !== JSON.stringify(storedMenu[index]));
    if (menuChanged || juiceMigrationPending || shawarmaMigrationPending || sizePriceMigrationPending) {
      try {
        if (menuChanged) localStorage.setItem(STORAGE_KEY, JSON.stringify(menu));
        if (juiceMigrationPending) localStorage.setItem(JUICE_MIGRATION_KEY, 'done');
        if (shawarmaMigrationPending) localStorage.setItem(SHAWARMA_MIGRATION_KEY, 'done');
        if (sizePriceMigrationPending) localStorage.setItem(SIZE_PRICES_MIGRATION_KEY, 'done');
      } catch { /* Keep the in-memory migration and retry if storage is unavailable. */ }
    }
    return menu;
  } catch {
    return seedMenu;
  }
}

export function saveMenu(menu: MenuItem[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(menu));
    return true;
  } catch {
    return false;
  }
}

export function readCategories(menu: MenuItem[] = []): string[] {
  const defaults = [...seedMenu.map((item) => item.category), ...menu.map((item) => item.category)];
  try {
    const stored = localStorage.getItem(CATEGORIES_STORAGE_KEY);
    const parsed: unknown = stored ? JSON.parse(stored) : [];
    const saved = Array.isArray(parsed) ? parsed.filter((value): value is string => typeof value === 'string' && Boolean(value.trim())) : [];
    return [...new Set([...defaults, ...saved])].sort((a, b) => a.localeCompare(b));
  } catch {
    return [...new Set(defaults)].sort((a, b) => a.localeCompare(b));
  }
}

export function saveCategories(categories: string[]): boolean {
  try {
    const normalized = [...new Set(categories.map((category) => category.trim()).filter(Boolean))];
    localStorage.setItem(CATEGORIES_STORAGE_KEY, JSON.stringify(normalized));
    return true;
  } catch {
    return false;
  }
}

function isMenuItem(value: unknown): value is MenuItem {
  if (!value || typeof value !== 'object') return false;
  const item = value as Record<string, unknown>;
  return typeof item.id === 'string'
    && typeof item.name === 'string'
    && typeof item.category === 'string'
    && typeof item.price === 'number'
    && Number.isFinite(item.price)
    && typeof item.description === 'string'
    && typeof item.image === 'string'
    && typeof item.available === 'boolean'
    && typeof item.vegetarian === 'boolean';
}
