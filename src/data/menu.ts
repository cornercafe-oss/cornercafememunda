import type { MenuItem } from '../types';

const item = (
  id: string,
  name: string,
  category: string,
  description: string,
  vegetarian: boolean,
): MenuItem => ({
  id,
  name,
  category,
  price: 0,
  description,
  image: `./menu-items/${id}.webp`,
  available: true,
  vegetarian,
});

export const seedMenu: MenuItem[] = [
  item('normal-al-faham', 'Normal Al Faham', 'Al Faham', 'Classic charcoal-grilled chicken with Al Faham spices.', false),
  item('peri-peri-al-faham', 'Peri-Peri Al Faham', 'Al Faham', 'Grilled chicken with a bold peri-peri chilli marinade.', false),
  item('honey-chilli-al-faham', 'Honey Chilli Al Faham', 'Al Faham', 'Grilled chicken finished with a sweet honey and chilli glaze.', false),

  item('porotta', 'Porotta', 'Breads', 'Flaky layered flatbread, served warm.', true),
  item('roti', 'Roti', 'Breads', 'Soft flatbread with lightly toasted edges.', true),
  item('naan', 'Naan', 'Breads', 'Soft, tandoor-baked flatbread.', true),
  item('butter-naan', 'Butter Naan', 'Breads', 'Soft naan finished with butter.', true),
  item('kuboos', 'Kuboos', 'Breads', 'Soft, thin Arabian-style flatbread.', true),

  item('chicken-chilli', 'Chicken Chilli', 'Chicken', 'Chicken tossed with chilli sauce, peppers and onions.', false),
  item('chicken-curry', 'Chicken Curry', 'Chicken', 'Tender chicken simmered in a spiced curry.', false),
  item('chicken-kadai', 'Chicken Kadai', 'Chicken', 'Chicken cooked with peppers and kadai spices.', false),
  item('chicken-pepper', 'Chicken Pepper', 'Chicken', 'Chicken coated in a pepper-forward masala.', false),
  item('beef-curry', 'Beef Curry', 'Beef', 'Beef simmered with warm Kerala spices.', false),
  item('beef-pepper', 'Beef Pepper', 'Beef', 'Beef tossed with cracked black pepper and spices.', false),

  item('kadala-curry', 'Kadala Curry', 'Vegetarian', 'Black chickpeas cooked in a Kerala-style curry.', true),
  item('green-peas-curry', 'Green Peas Curry', 'Vegetarian', 'Green peas simmered in a gently spiced curry.', true),
  item('gobi-manchurian', 'Gobi Manchurian', 'Vegetarian', 'Crisp cauliflower tossed in a tangy chilli sauce.', true),

  item('pineapple-juice', 'Pineapple Juice', 'Juices', 'Refreshing juice made with sweet pineapple.', true),
  item('lemon-soda', 'Lemon Soda', 'Juices', 'Chilled lemon and sparkling soda.', true),

  item('egg', 'Egg', 'Evening Snacks', 'A freshly prepared egg snack.', false),
  item('pathal', 'Pathal', 'Evening Snacks', 'A traditional North Malabar rice-flour flatbread.', true),
  item('egg-pathal', 'Egg + Pathal', 'Evening Snacks', 'Warm pathal served with egg.', false),
  item('meen-kay', 'Meen Kay', 'Evening Snacks', 'A savoury Malabar-style fish snack.', false),
  item('unnakaya', 'Unnakaya', 'Evening Snacks', 'A golden ripe-plantain snack with sweet coconut filling.', false),

  item('tea', 'Tea', 'Hot Drinks', 'Freshly brewed tea, served hot.', true),
  item('black-tea', 'Black Tea', 'Hot Drinks', 'Fragrant tea brewed without milk.', true),
  item('coffee', 'Coffee', 'Hot Drinks', 'Freshly brewed coffee, served hot.', true),
  item('boost', 'Boost', 'Hot Drinks', 'A warm, comforting malted drink.', true),
];
