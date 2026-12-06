-- Corner Cafe menu data, public reads, and allowlisted admin writes.
CREATE TABLE public.menu_categories (
  name text PRIMARY KEY CHECK (length(btrim(name)) BETWEEN 1 AND 40),
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE public.menu_items (
  id text PRIMARY KEY,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 55),
  category text NOT NULL REFERENCES public.menu_categories(name) ON UPDATE CASCADE ON DELETE RESTRICT,
  price numeric(10,2) NOT NULL DEFAULT 0 CHECK (price >= 0),
  size_prices jsonb,
  description text NOT NULL DEFAULT '',
  image text NOT NULL DEFAULT '',
  available boolean NOT NULL DEFAULT true,
  vegetarian boolean NOT NULL DEFAULT false,
  sort_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT menu_items_size_prices_valid CHECK (
    size_prices IS NULL OR (
      jsonb_typeof(size_prices) = 'object'
      AND size_prices ? 'full'
      AND size_prices ? 'half'
      AND size_prices ? 'quarter'
      AND (size_prices->>'full')::numeric >= 0
      AND (size_prices->>'half')::numeric >= 0
      AND (size_prices->>'quarter')::numeric >= 0
    )
  )
);

CREATE INDEX menu_items_category_order_idx ON public.menu_items (category, sort_order, name);
CREATE INDEX menu_items_available_order_idx ON public.menu_items (available, sort_order, name);

CREATE OR REPLACE FUNCTION public.is_corner_cafe_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $function$
  SELECT EXISTS (
    SELECT 1
    FROM auth.users AS account
    WHERE account.id = auth.uid()
      AND lower(account.email) = 'cornercafememunda@gmail.com'
  );
$function$;

REVOKE ALL ON FUNCTION public.is_corner_cafe_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_corner_cafe_admin() TO authenticated;

ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.menu_categories, public.menu_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_categories, public.menu_items TO authenticated;

CREATE POLICY menu_categories_public_read ON public.menu_categories
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY menu_categories_admin_insert ON public.menu_categories
  FOR INSERT TO authenticated WITH CHECK (public.is_corner_cafe_admin());
CREATE POLICY menu_categories_admin_update ON public.menu_categories
  FOR UPDATE TO authenticated USING (public.is_corner_cafe_admin()) WITH CHECK (public.is_corner_cafe_admin());
CREATE POLICY menu_categories_admin_delete ON public.menu_categories
  FOR DELETE TO authenticated USING (public.is_corner_cafe_admin());

CREATE POLICY menu_items_public_read ON public.menu_items
  FOR SELECT TO anon, authenticated USING (true);
CREATE POLICY menu_items_admin_insert ON public.menu_items
  FOR INSERT TO authenticated WITH CHECK (public.is_corner_cafe_admin());
CREATE POLICY menu_items_admin_update ON public.menu_items
  FOR UPDATE TO authenticated USING (public.is_corner_cafe_admin()) WITH CHECK (public.is_corner_cafe_admin());
CREATE POLICY menu_items_admin_delete ON public.menu_items
  FOR DELETE TO authenticated USING (public.is_corner_cafe_admin());

INSERT INTO public.menu_categories (name, sort_order) VALUES
  ('Al Faham', 0),
  ('Shawarma', 1),
  ('Breads', 2),
  ('Chicken', 3),
  ('Beef', 4),
  ('Vegetarian', 5),
  ('Juices', 6),
  ('Evening Snacks', 7),
  ('Hot Drinks', 8)
ON CONFLICT (name) DO NOTHING;

INSERT INTO public.menu_items (id, name, category, price, size_prices, description, image, available, vegetarian, sort_order) VALUES
  ('normal-al-faham', 'Normal Al Faham', 'Al Faham', 250, '{"full":250,"half":150,"quarter":90}'::jsonb, 'Classic charcoal-grilled chicken with Al Faham spices.', './menu-items/normal-al-faham.webp', true, false, 0),
  ('peri-peri-al-faham', 'Peri-Peri Al Faham', 'Al Faham', 280, '{"full":280,"half":170,"quarter":100}'::jsonb, 'Grilled chicken with a bold peri-peri chilli marinade.', './menu-items/peri-peri-al-faham.webp', true, false, 1),
  ('honey-chilli-al-faham', 'Honey Chilli Al Faham', 'Al Faham', 300, '{"full":300,"half":180,"quarter":110}'::jsonb, 'Grilled chicken finished with a sweet honey and chilli glaze.', './menu-items/honey-chilli-al-faham.webp', true, false, 2),
  ('shawarma', 'Shawarma', 'Shawarma', 100, NULL, 'Spiced chicken, crisp vegetables and garlic sauce wrapped in soft kuboos.', './menu-items/shawarma.webp', true, false, 3),
  ('plate-shawarma', 'Plate Shawarma', 'Shawarma', 180, NULL, 'Sliced shawarma chicken served with fries, pickles, kuboos and garlic mayonnaise.', './menu-items/plate-shawarma.webp', true, false, 4),
  ('porotta', 'Porotta', 'Breads', 15, NULL, 'Flaky layered flatbread, served warm.', './menu-items/porotta.webp', true, true, 5),
  ('roti', 'Roti', 'Breads', 20, NULL, 'Soft flatbread with lightly toasted edges.', './menu-items/roti.webp', true, true, 6),
  ('naan', 'Naan', 'Breads', 35, NULL, 'Soft, tandoor-baked flatbread.', './menu-items/naan.webp', true, true, 7),
  ('butter-naan', 'Butter Naan', 'Breads', 45, NULL, 'Soft naan finished with butter.', './menu-items/butter-naan.webp', true, true, 8),
  ('kuboos', 'Kuboos', 'Breads', 15, NULL, 'Soft, thin Arabian-style flatbread.', './menu-items/kuboos.webp', true, true, 9),
  ('chicken-chilli', 'Chicken Chilli', 'Chicken', 170, '{"full":170,"half":100,"quarter":60}'::jsonb, 'Chicken tossed with chilli sauce, peppers and onions.', './menu-items/chicken-chilli.webp', true, false, 10),
  ('chicken-curry', 'Chicken Curry', 'Chicken', 160, '{"full":160,"half":100,"quarter":60}'::jsonb, 'Tender chicken simmered in a spiced curry.', './menu-items/chicken-curry.webp', true, false, 11),
  ('chicken-kadai', 'Chicken Kadai', 'Chicken', 180, '{"full":180,"half":110,"quarter":70}'::jsonb, 'Chicken cooked with peppers and kadai spices.', './menu-items/chicken-kadai.webp', true, false, 12),
  ('chicken-pepper', 'Chicken Pepper', 'Chicken', 180, '{"full":180,"half":110,"quarter":70}'::jsonb, 'Chicken coated in a pepper-forward masala.', './menu-items/chicken-pepper.webp', true, false, 13),
  ('beef-curry', 'Beef Curry', 'Beef', 200, '{"full":200,"half":120,"quarter":70}'::jsonb, 'Beef simmered with warm Kerala spices.', './menu-items/beef-curry.webp', true, false, 14),
  ('beef-pepper', 'Beef Pepper', 'Beef', 210, '{"full":210,"half":130,"quarter":80}'::jsonb, 'Beef tossed with cracked black pepper and spices.', './menu-items/beef-pepper.webp', true, false, 15),
  ('kadala-curry', 'Kadala Curry', 'Vegetarian', 80, '{"full":80,"half":50,"quarter":30}'::jsonb, 'Black chickpeas cooked in a Kerala-style curry.', './menu-items/kadala-curry.webp', true, true, 16),
  ('green-peas-curry', 'Green Peas Curry', 'Vegetarian', 80, '{"full":80,"half":50,"quarter":30}'::jsonb, 'Green peas simmered in a gently spiced curry.', './menu-items/green-peas-curry.webp', true, true, 17),
  ('gobi-manchurian', 'Gobi Manchurian', 'Vegetarian', 150, '{"full":150,"half":90,"quarter":50}'::jsonb, 'Crisp cauliflower tossed in a tangy chilli sauce.', './menu-items/gobi-manchurian.webp', true, true, 18),
  ('pineapple-juice', 'Pineapple Juice', 'Juices', 90, NULL, 'Refreshing juice made with sweet pineapple.', './menu-items/pineapple-juice.webp', true, true, 19),
  ('lemon-soda', 'Lemon Soda', 'Juices', 60, NULL, 'Chilled lemon and sparkling soda.', './menu-items/lemon-soda.webp', true, true, 20),
  ('sweet-lemon-juice', 'Sweet Lemon Juice', 'Juices', 60, NULL, 'Sweet, freshly squeezed lemon juice served chilled.', './menu-items/sweet-lemon-juice.webp', true, true, 21),
  ('orange-juice', 'Orange Juice', 'Juices', 80, NULL, 'Fresh orange juice with a bright citrus flavour.', './menu-items/orange-juice.webp', true, true, 22),
  ('sapota-juice', 'Sapota Juice', 'Juices', 90, NULL, 'Creamy juice blended from ripe sapota, also known as chikoo.', './menu-items/sapota-juice.webp', true, true, 23),
  ('mint-lime', 'Mint Lime', 'Juices', 70, NULL, 'A cool lime drink blended with fresh mint.', './menu-items/mint-lime.webp', true, true, 24),
  ('lime-juice', 'Lime Juice', 'Juices', 40, NULL, 'Freshly squeezed lime juice served chilled.', './menu-items/lime-juice.webp', true, true, 25),
  ('pineapple-lime', 'Pineapple Lime', 'Juices', 100, NULL, 'Sweet pineapple juice lifted with a squeeze of fresh lime.', './menu-items/pineapple-lime.webp', true, true, 26),
  ('egg', 'Egg', 'Evening Snacks', 15, NULL, 'A freshly prepared egg snack.', './menu-items/egg.webp', true, false, 27),
  ('pathal', 'Pathal', 'Evening Snacks', 25, NULL, 'A traditional North Malabar rice-flour flatbread.', './menu-items/pathal.webp', true, true, 28),
  ('egg-pathal', 'Egg + Pathal', 'Evening Snacks', 40, NULL, 'Warm pathal served with egg.', './menu-items/egg-pathal.webp', true, false, 29),
  ('meen-kay', 'Meen Kay', 'Evening Snacks', 45, NULL, 'A savoury Malabar-style fish snack.', './menu-items/meen-kay.webp', true, false, 30),
  ('unnakaya', 'Unnakaya', 'Evening Snacks', 40, NULL, 'A golden ripe-plantain snack with sweet coconut filling.', './menu-items/unnakaya.webp', true, false, 31),
  ('tea', 'Tea', 'Hot Drinks', 15, NULL, 'Freshly brewed tea, served hot.', './menu-items/tea.webp', true, true, 32),
  ('black-tea', 'Black Tea', 'Hot Drinks', 10, NULL, 'Fragrant tea brewed without milk.', './menu-items/black-tea.webp', true, true, 33),
  ('coffee', 'Coffee', 'Hot Drinks', 20, NULL, 'Freshly brewed coffee, served hot.', './menu-items/coffee.webp', true, true, 34),
  ('boost', 'Boost', 'Hot Drinks', 30, NULL, 'A warm, comforting malted drink.', './menu-items/boost.webp', true, true, 35)
ON CONFLICT (id) DO NOTHING;
