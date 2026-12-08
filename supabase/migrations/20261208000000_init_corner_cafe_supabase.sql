-- Corner Cafe Supabase migration: schema, RLS policies, audit logging, storage policies, and realtime publication

CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE TABLE IF NOT EXISTS public.menu_admins (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.menu_admins ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.menu_admins FROM anon, authenticated;
GRANT SELECT ON public.menu_admins TO authenticated;

DROP POLICY IF EXISTS menu_admins_read_own ON public.menu_admins;
CREATE POLICY menu_admins_read_own ON public.menu_admins
  FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

CREATE OR REPLACE FUNCTION public.is_menu_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.menu_admins
    WHERE user_id = (SELECT auth.uid())
  );
$$;

REVOKE ALL ON FUNCTION public.is_menu_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_menu_admin() TO authenticated;

CREATE TABLE IF NOT EXISTS public.menu_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  slug text NOT NULL UNIQUE,
  description text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT menu_categories_name_check CHECK (length(btrim(name)) BETWEEN 1 AND 60),
  CONSTRAINT menu_categories_slug_check CHECK (length(btrim(slug)) >= 1),
  CONSTRAINT menu_categories_description_length CHECK (description IS NULL OR length(description) <= 200),
  CONSTRAINT menu_categories_display_order_bounds CHECK (display_order BETWEEN 0 AND 10000)
);

CREATE INDEX IF NOT EXISTS menu_categories_active_order_idx
  ON public.menu_categories (is_active, display_order, name);

DROP TRIGGER IF EXISTS menu_categories_updated_at ON public.menu_categories;
CREATE TRIGGER menu_categories_updated_at
  BEFORE UPDATE ON public.menu_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid NOT NULL REFERENCES public.menu_categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  slug text UNIQUE,
  name text NOT NULL,
  description text,
  price numeric(10,2) NOT NULL,
  size_prices jsonb,
  vegetarian boolean NOT NULL DEFAULT false,
  image_url text,
  image_key text,
  is_available boolean NOT NULL DEFAULT true,
  is_active boolean NOT NULL DEFAULT true,
  display_order integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT menu_items_name_check CHECK (length(btrim(name)) BETWEEN 1 AND 80),
  CONSTRAINT menu_items_description_length CHECK (description IS NULL OR length(description) <= 500),
  CONSTRAINT menu_items_price_check CHECK (price >= 0),
  CONSTRAINT menu_items_display_order_bounds CHECK (display_order BETWEEN 0 AND 10000),
  CONSTRAINT menu_items_image_url_https CHECK (image_url IS NULL OR image_url ~ '^https://'),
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

DROP TRIGGER IF EXISTS menu_items_updated_at ON public.menu_items;
CREATE TRIGGER menu_items_updated_at
  BEFORE UPDATE ON public.menu_items
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  image_url text NOT NULL,
  image_key text,
  display_order integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  placement text NOT NULL DEFAULT 'hero',
  CONSTRAINT hero_slides_title_check CHECK (length(btrim(title)) BETWEEN 1 AND 80),
  CONSTRAINT hero_slides_image_url_check CHECK (image_url ~ '^https://'),
  CONSTRAINT hero_slides_display_order_check CHECK (display_order BETWEEN 0 AND 10000),
  CONSTRAINT hero_slides_placement_check CHECK (placement IN ('hero', 'story'))
);

CREATE INDEX IF NOT EXISTS hero_slides_active_order_idx
  ON public.hero_slides (is_active, display_order, created_at);

DROP TRIGGER IF EXISTS hero_slides_updated_at ON public.hero_slides;
CREATE TRIGGER hero_slides_updated_at
  BEFORE UPDATE ON public.hero_slides
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at();

CREATE TABLE IF NOT EXISTS public.menu_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  target_table text NOT NULL CHECK (target_table IN ('menu_categories', 'menu_items', 'hero_slides')),
  target_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS menu_audit_logs_created_idx
  ON public.menu_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS menu_audit_logs_admin_created_idx
  ON public.menu_audit_logs (admin_user_id, created_at DESC);

CREATE OR REPLACE FUNCTION public.record_menu_audit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.menu_audit_logs (admin_user_id, action, target_table, target_id)
  VALUES (
    (SELECT auth.uid()),
    TG_OP,
    TG_TABLE_NAME,
    COALESCE(NEW.id, OLD.id)
  );
  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public.record_menu_audit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS menu_categories_audit_trigger ON public.menu_categories;
CREATE TRIGGER menu_categories_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_categories
  FOR EACH ROW
  EXECUTE FUNCTION public.record_menu_audit();

DROP TRIGGER IF EXISTS menu_items_audit_trigger ON public.menu_items;
CREATE TRIGGER menu_items_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.menu_items
  FOR EACH ROW
  EXECUTE FUNCTION public.record_menu_audit();

DROP TRIGGER IF EXISTS hero_slides_audit_trigger ON public.hero_slides;
CREATE TRIGGER hero_slides_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.hero_slides
  FOR EACH ROW
  EXECUTE FUNCTION public.record_menu_audit();

-- Row Level Security policies
ALTER TABLE public.menu_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_audit_logs ENABLE ROW LEVEL SECURITY;

GRANT USAGE ON SCHEMA public TO anon, authenticated;
REVOKE ALL ON public.menu_categories, public.menu_items, public.hero_slides, public.menu_audit_logs FROM anon, authenticated;
GRANT SELECT ON public.menu_categories, public.menu_items, public.hero_slides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.menu_categories, public.menu_items, public.hero_slides TO authenticated;
GRANT SELECT ON public.menu_audit_logs TO authenticated;

DROP POLICY IF EXISTS menu_categories_public_read ON public.menu_categories;
CREATE POLICY menu_categories_public_read ON public.menu_categories
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS menu_categories_auth_read ON public.menu_categories;
CREATE POLICY menu_categories_auth_read ON public.menu_categories
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_menu_admin());

DROP POLICY IF EXISTS menu_categories_admin_insert ON public.menu_categories;
CREATE POLICY menu_categories_admin_insert ON public.menu_categories
  FOR INSERT TO authenticated
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS menu_categories_admin_update ON public.menu_categories;
CREATE POLICY menu_categories_admin_update ON public.menu_categories
  FOR UPDATE TO authenticated
  USING (public.is_menu_admin())
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS menu_categories_admin_delete ON public.menu_categories;
CREATE POLICY menu_categories_admin_delete ON public.menu_categories
  FOR DELETE TO authenticated
  USING (public.is_menu_admin());

DROP POLICY IF EXISTS menu_items_public_read ON public.menu_items;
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

DROP POLICY IF EXISTS menu_items_auth_read ON public.menu_items;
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

DROP POLICY IF EXISTS menu_items_admin_insert ON public.menu_items;
CREATE POLICY menu_items_admin_insert ON public.menu_items
  FOR INSERT TO authenticated
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS menu_items_admin_update ON public.menu_items;
CREATE POLICY menu_items_admin_update ON public.menu_items
  FOR UPDATE TO authenticated
  USING (public.is_menu_admin())
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS menu_items_admin_delete ON public.menu_items;
CREATE POLICY menu_items_admin_delete ON public.menu_items
  FOR DELETE TO authenticated
  USING (public.is_menu_admin());

DROP POLICY IF EXISTS hero_slides_public_read ON public.hero_slides;
CREATE POLICY hero_slides_public_read ON public.hero_slides
  FOR SELECT TO anon
  USING (is_active = true);

DROP POLICY IF EXISTS hero_slides_auth_read ON public.hero_slides;
CREATE POLICY hero_slides_auth_read ON public.hero_slides
  FOR SELECT TO authenticated
  USING (is_active = true OR public.is_menu_admin());

DROP POLICY IF EXISTS hero_slides_admin_insert ON public.hero_slides;
CREATE POLICY hero_slides_admin_insert ON public.hero_slides
  FOR INSERT TO authenticated
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS hero_slides_admin_update ON public.hero_slides;
CREATE POLICY hero_slides_admin_update ON public.hero_slides
  FOR UPDATE TO authenticated
  USING (public.is_menu_admin())
  WITH CHECK (public.is_menu_admin());

DROP POLICY IF EXISTS hero_slides_admin_delete ON public.hero_slides;
CREATE POLICY hero_slides_admin_delete ON public.hero_slides
  FOR DELETE TO authenticated
  USING (public.is_menu_admin());

DROP POLICY IF EXISTS menu_audit_logs_admin_read ON public.menu_audit_logs;
CREATE POLICY menu_audit_logs_admin_read ON public.menu_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_menu_admin());

-- Storage bucket & RLS policies
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'menu-images',
  'menu-images',
  true,
  5242880,
  ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS menu_images_public_read ON storage.objects;
CREATE POLICY menu_images_public_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'menu-images');

DROP POLICY IF EXISTS menu_images_admin_insert ON storage.objects;
CREATE POLICY menu_images_admin_insert ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'menu-images' AND public.is_menu_admin());

DROP POLICY IF EXISTS menu_images_admin_update ON storage.objects;
CREATE POLICY menu_images_admin_update ON storage.objects
  FOR UPDATE TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_menu_admin())
  WITH CHECK (bucket_id = 'menu-images' AND public.is_menu_admin());

DROP POLICY IF EXISTS menu_images_admin_delete ON storage.objects;
CREATE POLICY menu_images_admin_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'menu-images' AND public.is_menu_admin());

-- Supabase Realtime publication for public menu updates
DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_categories;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.menu_items;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

DO $$
BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.hero_slides;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
