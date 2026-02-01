-- Revoke public execute permission on SECURITY DEFINER functions
-- to prevent enumeration attacks via direct RPC calls
-- These functions will still work in RLS policies

REVOKE EXECUTE ON FUNCTION public.has_role(uuid, app_role) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.get_user_organization_id(uuid) FROM PUBLIC;
REVOKE EXECUTE ON FUNCTION public.belongs_to_organization(uuid, uuid) FROM PUBLIC;

-- Grant execute to authenticated users (required for RLS policies to work when user is logged in)
GRANT EXECUTE ON FUNCTION public.has_role(uuid, app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_user_organization_id(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.belongs_to_organization(uuid, uuid) TO authenticated;