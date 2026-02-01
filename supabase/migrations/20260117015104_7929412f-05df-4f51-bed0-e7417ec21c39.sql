-- Fix security issues with organizations_public view
-- 1. Remove employee_code from the public view since it's sensitive
-- 2. Employee login uses SECURITY DEFINER RPC functions that don't need this exposed

-- Drop and recreate the view without employee_code
DROP VIEW IF EXISTS public.organizations_public;

CREATE VIEW public.organizations_public
WITH (security_invoker = on) AS
SELECT 
  id,
  name,
  admin_user_id,
  created_at,
  updated_at,
  (employee_password IS NOT NULL) as has_employee_password
FROM public.organizations;

-- Add comment explaining the security design
COMMENT ON VIEW public.organizations_public IS 
'Public view of organizations that hides sensitive fields (employee_code, employee_password). 
Access is controlled by RLS on the base organizations table. 
Employee authentication uses SECURITY DEFINER RPC functions (verify_employee_login, get_organization_by_code) 
that bypass RLS to validate credentials securely.';

-- Grant SELECT on the view (inherits RLS from base table via security_invoker)
GRANT SELECT ON public.organizations_public TO anon, authenticated;