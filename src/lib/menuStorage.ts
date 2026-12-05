import { seedMenu } from '../data/menu';
import type { MenuItem } from '../types';

const STORAGE_KEY = 'corner-cafe-menu-v3';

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
    if (menu.some((item, index) => item.price !== storedMenu[index]?.price)) {
      try { localStorage.setItem(STORAGE_KEY, JSON.stringify(menu)); } catch { /* Keep the in-memory migration if storage is unavailable. */ }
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
