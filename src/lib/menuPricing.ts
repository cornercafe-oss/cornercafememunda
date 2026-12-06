export const SIZE_PRICE_CATEGORIES = ['Al Faham', 'Chicken', 'Beef', 'Vegetarian'] as const;

export function usesSizePrices(category: string): boolean {
  return (SIZE_PRICE_CATEGORIES as readonly string[]).includes(category);
}
