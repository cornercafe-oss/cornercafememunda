export type ServingSizePrices = {
  full: number;
  half: number;
  quarter: number;
};

export type DatabaseMenuCategory = {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

export type DatabaseMenuItem = {
  id: string;
  category_id: string;
  slug: string | null;
  name: string;
  description: string | null;
  price: number | string;
  size_prices: ServingSizePrices | null;
  vegetarian: boolean;
  image_url: string | null;
  image_key: string | null;
  is_available: boolean;
  is_active: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
};

export type DatabaseMenuAdmin = {
  user_id: string;
  created_at: string;
};

export type DatabaseHeroSlide = {
  id: string;
  title: string;
  image_url: string;
  image_key: string | null;
  placement: 'hero' | 'story';
  display_order: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};
