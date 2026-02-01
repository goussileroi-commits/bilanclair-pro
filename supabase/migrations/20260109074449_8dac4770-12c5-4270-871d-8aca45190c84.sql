-- Update profiles RLS policies to add explicit authentication checks

-- Drop and recreate SELECT policy with explicit auth check
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leur propre profil" ON public.profiles;
CREATE POLICY "Les utilisateurs peuvent voir leur propre profil"
ON public.profiles FOR SELECT
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Drop and recreate INSERT policy with explicit auth check
DROP POLICY IF EXISTS "Les utilisateurs peuvent créer leur propre profil" ON public.profiles;
CREATE POLICY "Les utilisateurs peuvent créer leur propre profil"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Drop and recreate UPDATE policy with explicit auth check
DROP POLICY IF EXISTS "Les utilisateurs peuvent modifier leur propre profil" ON public.profiles;
CREATE POLICY "Les utilisateurs peuvent modifier leur propre profil"
ON public.profiles FOR UPDATE
USING (auth.uid() IS NOT NULL AND auth.uid() = user_id);

-- Add a policy to allow admins to view profiles in their organization (for employee management)
CREATE POLICY "Admins can view organization member profiles"
ON public.profiles FOR SELECT
USING (
  auth.uid() IS NOT NULL AND
  EXISTS (
    SELECT 1 FROM public.organizations o
    JOIN public.user_roles ur ON ur.organization_id = o.id
    WHERE o.admin_user_id = auth.uid()
    AND ur.user_id = profiles.user_id
  )
);