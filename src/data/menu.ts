import type { MenuItem } from '../types';

const image = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=900&q=82`;

export const seedMenu: MenuItem[] = [
  { id: 'porotta', name: 'Kerala Porotta', category: 'Kerala favourites', price: 15, description: 'Flaky, layered and freshly made.', image: image('photo-1601050690597-df0568f70950'), available: true, vegetarian: true },
  { id: 'alfaham', name: 'Chicken Alfaham', category: 'From the grill', price: 220, description: 'Smoky grilled chicken, full of flavour.', image: image('photo-1626082927389-6cd097cdc6ec'), available: true, vegetarian: false },
  { id: 'mandi', name: 'Alfaham Mandi', category: 'From the grill', price: 280, description: 'Fragrant rice with charcoal chicken.', image: image('photo-1512058564366-18510be2db19'), available: true, vegetarian: false },
  { id: 'chickenbiriyani', name: 'Chicken Biriyani', category: 'Kerala favourites', price: 160, description: 'Dum-cooked rice and tender chicken.', image: image('photo-1563379091339-03246963d96c'), available: true, vegetarian: false },
  { id: 'beefroast', name: 'Kerala Beef Roast', category: 'Kerala favourites', price: 190, description: 'Slow-roasted with warm Kerala spices.', image: image('photo-1603894584373-5ac82b2ae398'), available: true, vegetarian: false },
  { id: 'chicken65', name: 'Chicken 65', category: 'From the grill', price: 140, description: 'Crispy, spicy and made for sharing.', image: image('photo-1604908176997-125f25cc6f3d'), available: true, vegetarian: false },
  { id: 'gheeroast', name: 'Ghee Roast Dosa', category: 'Small plates', price: 90, description: 'Golden and crisp with coconut chutney.', image: image('photo-1589301760014-d929f3979dbc'), available: true, vegetarian: true },
  { id: 'lime', name: 'Fresh Lime', category: 'Something to sip', price: 35, description: 'Freshly squeezed, sweet or salted.', image: image('photo-1513558161293-cdaf765edfd7'), available: true, vegetarian: true },
  { id: 'tea', name: 'Sulaimani Tea', category: 'Something to sip', price: 20, description: 'A warm, fragrant Malabar classic.', image: image('photo-1571934811356-5cc061b6821f'), available: false, vegetarian: true },
];
