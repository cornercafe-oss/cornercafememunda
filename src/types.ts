export type MenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  sizePrices?: {
    full: number;
    half: number;
    quarter: number;
  };
  description: string;
  image: string;
  available: boolean;
  vegetarian: boolean;
};

export type MenuItemDraft = Omit<MenuItem, 'id'>;
