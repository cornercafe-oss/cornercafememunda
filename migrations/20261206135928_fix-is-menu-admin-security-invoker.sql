-- Convert public.is_menu_admin() to SECURITY INVOKER so it respects menu_admins RLS without privilege escalation.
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
