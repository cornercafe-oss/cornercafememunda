import type { ServingSizePrices } from './types/database.types';

export type MenuCategory = {
  id: string;
  name: string;
  slug: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
};

export type CategoryDraft = {
  name: string;
  description: string;
  displayOrder: number;
  isActive: boolean;
};

export type MenuItem = {
  id: string;
  categoryId: string;
  category: string;
  slug: string | null;
  name: string;
  price: number;
  sizePrices?: ServingSizePrices;
  description: string;
  imageUrl: string;
  imageKey: string | null;
  available: boolean;
  isActive: boolean;
  displayOrder: number;
};

export type MenuItemDraft = {
  name: string;
  categoryId: string;
  category: string;
  price: number;
  sizePrices?: ServingSizePrices;
  description: string;
  imageUrl: string;
  imageKey: string | null;
  imageFile?: File | null;
  removeImage?: boolean;
  available: boolean;
  isActive: boolean;
  displayOrder: number;
};

export type SlidePlacement = 'hero' | 'story';

export type HeroSlide = {
  id: string;
  title: string;
  imageUrl: string;
  imageKey: string | null;
  placement: SlidePlacement;
  displayOrder: number;
  isActive: boolean;
};

export type HeroSlideDraft = {
  title: string;
  imageUrl: string;
  imageKey: string | null;
  imageFile?: File | null;
  placement: SlidePlacement;
  displayOrder: number;
  isActive: boolean;
};
