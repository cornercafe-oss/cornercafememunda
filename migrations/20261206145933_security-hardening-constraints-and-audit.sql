-- Additive database constraints, HTTPS image URL enforcement, trigger hardening, and minimal admin audit trail.

ALTER TABLE public.menu_categories
  DROP CONSTRAINT IF EXISTS menu_categories_display_order_bounds,
  ADD CONSTRAINT menu_categories_display_order_bounds CHECK (display_order BETWEEN 0 AND 10000),
  DROP CONSTRAINT IF EXISTS menu_categories_description_length,
  ADD CONSTRAINT menu_categories_description_length CHECK (description IS NULL OR length(description) <= 200);

ALTER TABLE public.menu_items
  DROP CONSTRAINT IF EXISTS menu_items_display_order_bounds,
  ADD CONSTRAINT menu_items_display_order_bounds CHECK (display_order BETWEEN 0 AND 10000),
  DROP CONSTRAINT IF EXISTS menu_items_description_length,
  ADD CONSTRAINT menu_items_description_length CHECK (description IS NULL OR length(description) <= 500),
  DROP CONSTRAINT IF EXISTS menu_items_image_url_https,
  ADD CONSTRAINT menu_items_image_url_https CHECK (image_url IS NULL OR image_url ~ '^https://');

-- Prevent direct RPC invocation of trigger functions by client roles.
REVOKE ALL ON FUNCTION public.notify_menu_change() FROM PUBLIC, anon, authenticated;

-- Minimal administrator audit trail (append-only via triggers, no client writes).
CREATE TABLE IF NOT EXISTS public.menu_audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  action text NOT NULL CHECK (action IN ('INSERT', 'UPDATE', 'DELETE')),
  target_table text NOT NULL CHECK (target_table IN ('menu_categories', 'menu_items')),
  target_id uuid,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS menu_audit_logs_created_idx
  ON public.menu_audit_logs (created_at DESC);

CREATE INDEX IF NOT EXISTS menu_audit_logs_admin_created_idx
  ON public.menu_audit_logs (admin_user_id, created_at DESC);

ALTER TABLE public.menu_audit_logs ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.menu_audit_logs FROM anon, authenticated;
GRANT SELECT ON public.menu_audit_logs TO authenticated;

DROP POLICY IF EXISTS menu_audit_logs_admin_read ON public.menu_audit_logs;
CREATE POLICY menu_audit_logs_admin_read ON public.menu_audit_logs
  FOR SELECT TO authenticated
  USING (public.is_menu_admin());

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
