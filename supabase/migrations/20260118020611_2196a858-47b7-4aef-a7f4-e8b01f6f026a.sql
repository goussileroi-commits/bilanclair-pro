-- Drop the unique constraint that requires organization_id
ALTER TABLE public.user_roles DROP CONSTRAINT IF EXISTS user_roles_user_id_organization_id_key;

-- Add a new unique constraint that allows for super_admin without organization
-- (user_id, role) for super_admin, (user_id, organization_id) for others
CREATE UNIQUE INDEX IF NOT EXISTS user_roles_user_id_org_unique 
ON public.user_roles (user_id, organization_id) 
WHERE role != 'super_admin';

CREATE UNIQUE INDEX IF NOT EXISTS user_roles_super_admin_unique 
ON public.user_roles (user_id) 
WHERE role = 'super_admin';