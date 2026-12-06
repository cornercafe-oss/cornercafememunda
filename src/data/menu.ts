import type { ServingSizePrices } from '../types/database.types';

type SeedMenuItem = {
  id: string;
  name: string;
  category: string;
  price: number;
  sizePrices?: ServingSizePrices;
  description: string;
  image: string;
  available: boolean;
  vegetarian: boolean;
};

const item = (
  id: string,
  name: string,
  category: string,
  price: number,
  description: string,
  vegetarian: boolean,
): SeedMenuItem => ({
  id,
  name,
  category,
  price,
  description,
  image: `./menu-items/${id}.webp`,
  available: true,
  vegetarian,
});

export const seedMenu: SeedMenuItem[] = [
  item(
    'normal-al-faham',
    'Normal Al Faham',
    'Al Faham',
    250,
    'Classic charcoal-grilled chicken with Al Faham spices.',
    false,
  ),
  item(
    'peri-peri-al-faham',
    'Peri-Peri Al Faham',
    'Al Faham',
    280,
    'Grilled chicken with a bold peri-peri chilli marinade.',
    false,
  ),
  item(
    'honey-chilli-al-faham',
    'Honey Chilli Al Faham',
    'Al Faham',
    300,
    'Grilled chicken finished with a sweet honey and chilli glaze.',
    false,
  ),

  item(
    'shawarma',
    'Shawarma',
    'Shawarma',
    100,
    'Spiced chicken, crisp vegetables and garlic sauce wrapped in soft kuboos.',
    false,
  ),
  item(
    'plate-shawarma',
    'Plate Shawarma',
    'Shawarma',
    180,
    'Sliced shawarma chicken served with fries, pickles, kuboos and garlic mayonnaise.',
    false,
  ),

  item('porotta', 'Porotta', 'Breads', 15, 'Flaky layered flatbread, served warm.', true),
  item('roti', 'Roti', 'Breads', 20, 'Soft flatbread with lightly toasted edges.', true),
  item('naan', 'Naan', 'Breads', 35, 'Soft, tandoor-baked flatbread.', true),
  item('butter-naan', 'Butter Naan', 'Breads', 45, 'Soft naan finished with butter.', true),
  item('kuboos', 'Kuboos', 'Breads', 15, 'Soft, thin Arabian-style flatbread.', true),

  item(
    'chicken-chilli',
    'Chicken Chilli',
    'Chicken',
    170,
    'Chicken tossed with chilli sauce, peppers and onions.',
    false,
  ),
  item(
    'chicken-curry',
    'Chicken Curry',
    'Chicken',
    160,
    'Tender chicken simmered in a spiced curry.',
    false,
  ),
  item(
    'chicken-kadai',
    'Chicken Kadai',
    'Chicken',
    180,
    'Chicken cooked with peppers and kadai spices.',
    false,
  ),
  item(
    'chicken-pepper',
    'Chicken Pepper',
    'Chicken',
    180,
    'Chicken coated in a pepper-forward masala.',
    false,
  ),
  item('beef-curry', 'Beef Curry', 'Beef', 200, 'Beef simmered with warm Kerala spices.', false),
  item(
    'beef-pepper',
    'Beef Pepper',
    'Beef',
    210,
    'Beef tossed with cracked black pepper and spices.',
    false,
  ),

  item(
    'kadala-curry',
    'Kadala Curry',
    'Vegetarian',
    80,
    'Black chickpeas cooked in a Kerala-style curry.',
    true,
  ),
  item(
    'green-peas-curry',
    'Green Peas Curry',
    'Vegetarian',
    80,
    'Green peas simmered in a gently spiced curry.',
    true,
  ),
  item(
    'gobi-manchurian',
    'Gobi Manchurian',
    'Vegetarian',
    150,
    'Crisp cauliflower tossed in a tangy chilli sauce.',
    true,
  ),

  item(
    'pineapple-juice',
    'Pineapple Juice',
    'Juices',
    90,
    'Refreshing juice made with sweet pineapple.',
    true,
  ),
  item('lemon-soda', 'Lemon Soda', 'Juices', 60, 'Chilled lemon and sparkling soda.', true),
  item(
    'sweet-lemon-juice',
    'Sweet Lemon Juice',
    'Juices',
    60,
    'Sweet, freshly squeezed lemon juice served chilled.',
    true,
  ),
  item(
    'orange-juice',
    'Orange Juice',
    'Juices',
    80,
    'Fresh orange juice with a bright citrus flavour.',
    true,
  ),
  item(
    'sapota-juice',
    'Sapota Juice',
    'Juices',
    90,
    'Creamy juice blended from ripe sapota, also known as chikoo.',
    true,
  ),
  item('mint-lime', 'Mint Lime', 'Juices', 70, 'A cool lime drink blended with fresh mint.', true),
  item(
    'lime-juice',
    'Lime Juice',
    'Juices',
    40,
    'Freshly squeezed lime juice served chilled.',
    true,
  ),
  item(
    'pineapple-lime',
    'Pineapple Lime',
    'Juices',
    100,
    'Sweet pineapple juice lifted with a squeeze of fresh lime.',
    true,
  ),

  item('egg', 'Egg', 'Evening Snacks', 15, 'A freshly prepared egg snack.', false),
  item(
    'pathal',
    'Pathal',
    'Evening Snacks',
    25,
    'A traditional North Malabar rice-flour flatbread.',
    true,
  ),
  item('egg-pathal', 'Egg + Pathal', 'Evening Snacks', 40, 'Warm pathal served with egg.', false),
  item('meen-kay', 'Meen Kay', 'Evening Snacks', 45, 'A savoury Malabar-style fish snack.', false),
  item(
    'unnakaya',
    'Unnakaya',
    'Evening Snacks',
    40,
    'A golden ripe-plantain snack with sweet coconut filling.',
    false,
  ),

  item('tea', 'Tea', 'Hot Drinks', 15, 'Freshly brewed tea, served hot.', true),
  item('black-tea', 'Black Tea', 'Hot Drinks', 10, 'Fragrant tea brewed without milk.', true),
  item('coffee', 'Coffee', 'Hot Drinks', 20, 'Freshly brewed coffee, served hot.', true),
  item('boost', 'Boost', 'Hot Drinks', 30, 'A warm, comforting malted drink.', true),
];

const demoSizePrices: Record<string, ServingSizePrices> = {
  'normal-al-faham': { full: 250, half: 150, quarter: 90 },
  'peri-peri-al-faham': { full: 280, half: 170, quarter: 100 },
  'honey-chilli-al-faham': { full: 300, half: 180, quarter: 110 },
  'chicken-chilli': { full: 170, half: 100, quarter: 60 },
  'chicken-curry': { full: 160, half: 100, quarter: 60 },
  'chicken-kadai': { full: 180, half: 110, quarter: 70 },
  'chicken-pepper': { full: 180, half: 110, quarter: 70 },
  'beef-curry': { full: 200, half: 120, quarter: 70 },
  'beef-pepper': { full: 210, half: 130, quarter: 80 },
  'kadala-curry': { full: 80, half: 50, quarter: 30 },
  'green-peas-curry': { full: 80, half: 50, quarter: 30 },
  'gobi-manchurian': { full: 150, half: 90, quarter: 50 },
};

for (const dish of seedMenu) {
  const sizePrices = demoSizePrices[dish.id];
  if (sizePrices) dish.sizePrices = sizePrices;
}
