-- Upgrade Corner Cafe backend to UUID-based dynamic menu, admin allowlist, storage metadata, and realtime sync.

DROP TABLE IF EXISTS public.menu_items;
DROP TABLE IF EXISTS public.menu_categories;
DROP FUNCTION IF EXISTS public.is_corner_cafe_admin();

-- 1. Authorized menu administrators allowlist
CREATE TABLE IF NOT EXISTS public.menu_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.menu_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.menu_admins FROM anon, authenticated;
GRANT SELECT ON public.menu_admins TO authenticated;

CREATE POLICY menu_admins_read_own ON public.menu_admins
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.is_menu_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = pg_catalog, public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.menu_admins
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_menu_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_menu_admin() TO authenticated;

-- 2. Menu categories
CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 60),
  slug text NOT NULL UNIQUE CHECK (length(btrim(slug)) >= 1),
  description text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS menu_categories_active_order_idx
  ON public.menu_categories (is_active, display_order, name);

CREATE TRIGGER menu_categories_updated_at
  BEFORE UPDATE ON public.menu_categories
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

-- 3. Menu items
CREATE TABLE IF NOT EXISTS public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.menu_categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  slug text UNIQUE,
  name text NOT NULL CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  description text,
  price numeric(10,2) NOT NULL CHECK (price >= 0),
  size_prices jsonb,
  vegetarian boolean NOT NULL DEFAULT false,
  image_url text,
  image_key text,
  is_available boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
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

CREATE INDEX IF NOT EXISTS menu_items_category_order_idx
  ON public.menu_items (category_id, display_order, name);

CREATE INDEX IF NOT EXISTS menu_items_active_avail_order_idx
  ON public.menu_items (is_active, is_available, display_order, name);

CREATE TRIGGER menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

-- 4. Row Level Security & Grants
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON public.menu_categories, public.menu_items FROM anon, authenticated;
GRANT SELECT ON public.menu_categories, public.menu_items TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_categories, public.menu_items TO authenticated;

CREATE POLICY menu_categories_public_read ON public.menu_categories
  FOR SELECT TO anon
  USING (is_active = true);

CREATE POLICY menu_categories_auth_read ON public.menu_categories
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_menu_admin());

CREATE POLICY menu_categories_admin_insert ON public.menu_categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_menu_admin());

CREATE POLICY menu_categories_admin_update ON public.menu_categories
  FOR UPDATE TO authenticated
  USING (public.is_menu_admin())
  WITH CHECK (public.is_menu_admin());

CREATE POLICY menu_categories_admin_delete ON public.menu_categories
  FOR DELETE TO authenticated
  USING (public.is_menu_admin());

CREATE POLICY menu_items_public_read ON public.menu_items
  FOR SELECT TO anon
  USING (
    is_active = true
    AND EXISTS (
      SELECT 1
      FROM public.menu_categories c
      WHERE c.id = category_id AND c.is_active = true
    )
  );

CREATE POLICY menu_items_auth_read ON public.menu_items
  FOR SELECT TO authenticated
  USING (
    public.is_menu_admin()
    OR (
      is_active = true
      AND EXISTS (
        SELECT 1
        FROM public.menu_categories c
        WHERE c.id = category_id AND c.is_active = true
      )
    )
  );

CREATE POLICY menu_items_admin_insert ON public.menu_items
  FOR INSERT TO authenticated
  WITH CHECK (public.is_menu_admin());

CREATE POLICY menu_items_admin_update ON public.menu_items
  FOR UPDATE TO authenticated
  USING (public.is_menu_admin())
  WITH CHECK (public.is_menu_admin());

CREATE POLICY menu_items_admin_delete ON public.menu_items
  FOR DELETE TO authenticated
  USING (public.is_menu_admin());

-- 5. Realtime channel and publish triggers for live menu synchronization
INSERT INTO realtime.channels (pattern, description, enabled)
VALUES ('menu:%', 'Live Corner Cafe menu updates', true)
ON CONFLICT (pattern) DO UPDATE
SET description = EXCLUDED.description,
    enabled = EXCLUDED.enabled;

ALTER TABLE realtime.channels ENABLE ROW LEVEL SECURITY;
ALTER TABLE realtime.messages ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS menu_channels_public_read ON realtime.channels;
CREATE POLICY menu_channels_public_read ON realtime.channels
  FOR SELECT TO anon, authenticated
  USING (pattern = 'menu:%' AND enabled = true);

CREATE OR REPLACE FUNCTION public.notify_menu_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = pg_catalog, public, realtime, pg_temp
AS $$
BEGIN
  PERFORM realtime.publish(
    'menu:public',
    'menu_changed',
    jsonb_build_object(
      'table', TG_TABLE_NAME,
      'op', TG_OP,
      'at', now()
    )
  );
  RETURN NULL;
END;
$$;

CREATE TRIGGER menu_categories_realtime_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_categories
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_menu_change();

CREATE TRIGGER menu_items_realtime_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_items
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_menu_change();
