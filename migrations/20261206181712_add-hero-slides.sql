-- Dynamic hero banner slides / promotional offer images with RLS, realtime sync, and audit logging.

CREATE TABLE IF NOT EXISTS public.hero_slides (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 80),
  image_url text NOT NULL CHECK (image_url ~ '^https://'),
  image_key text,
  display_order integer NOT NULL DEFAULT 0 CHECK (display_order BETWEEN 0 AND 10000),
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS hero_slides_active_order_idx
  ON public.hero_slides (is_active, display_order, created_at);

DROP TRIGGER IF EXISTS hero_slides_updated_at ON public.hero_slides;
CREATE TRIGGER hero_slides_updated_at
  BEFORE UPDATE ON public.hero_slides
  FOR EACH ROW
  EXECUTE FUNCTION system.update_updated_at();

ALTER TABLE public.hero_slides ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.hero_slides FROM anon, authenticated;
GRANT SELECT ON public.hero_slides TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hero_slides TO authenticated;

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

-- Extend audit log target_table constraint and attach audit + realtime triggers.
ALTER TABLE public.menu_audit_logs
  DROP CONSTRAINT IF EXISTS menu_audit_logs_target_table_check,
  ADD CONSTRAINT menu_audit_logs_target_table_check
    CHECK (target_table IN ('menu_categories', 'menu_items', 'hero_slides'));

DROP TRIGGER IF EXISTS hero_slides_audit_trigger ON public.hero_slides;
CREATE TRIGGER hero_slides_audit_trigger
  AFTER INSERT OR UPDATE OR DELETE ON public.hero_slides
  FOR EACH ROW
  EXECUTE FUNCTION public.record_menu_audit();

DROP TRIGGER IF EXISTS hero_slides_realtime_notify ON public.hero_slides;
CREATE TRIGGER hero_slides_realtime_notify
  AFTER INSERT OR UPDATE OR DELETE ON public.hero_slides
  FOR EACH STATEMENT
  EXECUTE FUNCTION public.notify_menu_change();
