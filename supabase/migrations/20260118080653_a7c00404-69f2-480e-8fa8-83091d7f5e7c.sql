-- Permettre aux admins de voir les emails des membres de leur organisation
-- (nécessaire pour la liste des membres dans useOrganization)

DROP POLICY IF EXISTS "Users can only view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view profiles in same org" ON public.profiles;

-- Politique: Les utilisateurs peuvent voir leur propre profil
CREATE POLICY "Users can view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- Politique: Les admins peuvent voir les profils des membres de leur organisation
CREATE POLICY "Admins can view org member profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.user_roles ur1
    WHERE ur1.user_id = auth.uid() 
      AND ur1.role = 'admin'
      AND ur1.organization_id IN (
        SELECT ur2.organization_id FROM public.user_roles ur2 
        WHERE ur2.user_id = profiles.user_id
      )
  )
);