-- 1. Corriger la vue organizations_public pour cacher les données sensibles
DROP VIEW IF EXISTS public.organizations_public;

CREATE VIEW public.organizations_public
WITH (security_invoker = on) AS
SELECT 
  id,
  name,
  created_at
  -- Exclusion: admin_user_id, employee_password, employee_code, has_employee_password
FROM public.organizations;

-- 2. Ajouter RLS sur la table profiles pour restreindre l'accès aux emails
-- D'abord supprimer les anciennes politiques si elles existent
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leur propre profil" ON public.profiles;
DROP POLICY IF EXISTS "Les utilisateurs peuvent créer leur propre profil" ON public.profiles;
DROP POLICY IF EXISTS "Les utilisateurs peuvent modifier leur propre profil" ON public.profiles;

-- Recréer avec des politiques plus strictes
CREATE POLICY "Users can only view own profile"
ON public.profiles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- 3. Mettre à jour les politiques organizations pour exclure les champs sensibles dans les requêtes
-- Créer une fonction sécurisée pour vérifier le mot de passe employé sans exposer le hash
CREATE OR REPLACE FUNCTION public.check_organization_has_password(_org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT employee_password IS NOT NULL
  FROM public.organizations
  WHERE id = _org_id
$$;

-- 4. Ajouter RLS sur password_verification_attempts (manquant)
ALTER TABLE public.password_verification_attempts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "No direct access to password attempts"
ON public.password_verification_attempts FOR ALL
USING (false);