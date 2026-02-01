-- 1. Créer l'enum pour les rôles
CREATE TYPE public.app_role AS ENUM ('admin', 'employee');

-- 2. Créer la table des entreprises (pour lier admin et employés)
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL DEFAULT 'Mon entreprise',
  admin_user_id uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- 3. Créer la table des rôles utilisateurs
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL DEFAULT 'employee',
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  UNIQUE (user_id, organization_id)
);

-- 4. Créer la table des invitations
CREATE TABLE public.invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE NOT NULL,
  email text NOT NULL,
  token text NOT NULL UNIQUE DEFAULT gen_random_uuid()::text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'accepted', 'expired')),
  invited_by uuid NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  expires_at timestamp with time zone NOT NULL DEFAULT (now() + interval '7 days')
);

-- 5. Ajouter organization_id aux tables existantes
ALTER TABLE public.produits ADD COLUMN organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.ventes ADD COLUMN organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;
ALTER TABLE public.frais_globaux ADD COLUMN organization_id uuid REFERENCES public.organizations(id) ON DELETE CASCADE;

-- 6. Activer RLS sur les nouvelles tables
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;

-- 7. Fonction pour vérifier si un utilisateur a un rôle dans une organisation
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- 8. Fonction pour obtenir l'organisation d'un utilisateur
CREATE OR REPLACE FUNCTION public.get_user_organization_id(_user_id uuid)
RETURNS uuid
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT organization_id
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;

-- 9. Fonction pour vérifier appartenance à une organisation
CREATE OR REPLACE FUNCTION public.belongs_to_organization(_user_id uuid, _org_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND organization_id = _org_id
  )
$$;

-- 10. Politiques RLS pour organizations
CREATE POLICY "Admins can view their organization"
ON public.organizations FOR SELECT
USING (admin_user_id = auth.uid() OR public.belongs_to_organization(auth.uid(), id));

CREATE POLICY "Admins can update their organization"
ON public.organizations FOR UPDATE
USING (admin_user_id = auth.uid());

CREATE POLICY "Users can create organizations"
ON public.organizations FOR INSERT
WITH CHECK (admin_user_id = auth.uid());

-- 11. Politiques RLS pour user_roles
CREATE POLICY "Users can view roles in their organization"
ON public.user_roles FOR SELECT
USING (public.belongs_to_organization(auth.uid(), organization_id));

CREATE POLICY "Admins can manage roles"
ON public.user_roles FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.organizations 
    WHERE id = organization_id AND admin_user_id = auth.uid()
  )
);

CREATE POLICY "Users can insert their own role"
ON public.user_roles FOR INSERT
WITH CHECK (user_id = auth.uid());

-- 12. Politiques RLS pour invitations
CREATE POLICY "Admins can manage invitations"
ON public.invitations FOR ALL
USING (
  EXISTS (
    SELECT 1 FROM public.organizations 
    WHERE id = organization_id AND admin_user_id = auth.uid()
  )
);

CREATE POLICY "Anyone can view invitation by token"
ON public.invitations FOR SELECT
USING (true);

-- 13. Mettre à jour les politiques RLS existantes pour utiliser organization_id
-- Produits
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leurs produits" ON public.produits;
DROP POLICY IF EXISTS "Les utilisateurs peuvent créer leurs produits" ON public.produits;
DROP POLICY IF EXISTS "Les utilisateurs peuvent modifier leurs produits" ON public.produits;
DROP POLICY IF EXISTS "Les utilisateurs peuvent supprimer leurs produits" ON public.produits;

CREATE POLICY "Organization members can view products"
ON public.produits FOR SELECT
USING (
  organization_id IS NULL AND auth.uid() = user_id
  OR public.belongs_to_organization(auth.uid(), organization_id)
);

CREATE POLICY "Admins can create products"
ON public.produits FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update products"
ON public.produits FOR UPDATE
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can delete products"
ON public.produits FOR DELETE
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

-- Ventes
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leurs ventes" ON public.ventes;
DROP POLICY IF EXISTS "Les utilisateurs peuvent créer leurs ventes" ON public.ventes;
DROP POLICY IF EXISTS "Les utilisateurs peuvent modifier leurs ventes" ON public.ventes;
DROP POLICY IF EXISTS "Les utilisateurs peuvent supprimer leurs ventes" ON public.ventes;

CREATE POLICY "Organization members can view sales"
ON public.ventes FOR SELECT
USING (
  organization_id IS NULL AND auth.uid() = user_id
  OR public.belongs_to_organization(auth.uid(), organization_id)
);

CREATE POLICY "Organization members can create sales"
ON public.ventes FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.belongs_to_organization(auth.uid(), organization_id))
);

CREATE POLICY "Organization members can update sales"
ON public.ventes FOR UPDATE
USING (
  organization_id IS NULL AND auth.uid() = user_id
  OR public.belongs_to_organization(auth.uid(), organization_id)
);

CREATE POLICY "Admins can delete sales"
ON public.ventes FOR DELETE
USING (
  organization_id IS NULL AND auth.uid() = user_id
  OR (public.belongs_to_organization(auth.uid(), organization_id) AND public.has_role(auth.uid(), 'admin'))
);

-- Frais globaux
DROP POLICY IF EXISTS "Les utilisateurs peuvent voir leurs frais" ON public.frais_globaux;
DROP POLICY IF EXISTS "Les utilisateurs peuvent créer leurs frais" ON public.frais_globaux;
DROP POLICY IF EXISTS "Les utilisateurs peuvent modifier leurs frais" ON public.frais_globaux;
DROP POLICY IF EXISTS "Les utilisateurs peuvent supprimer leurs frais" ON public.frais_globaux;

CREATE POLICY "Organization members can view expenses"
ON public.frais_globaux FOR SELECT
USING (
  organization_id IS NULL AND auth.uid() = user_id
  OR public.belongs_to_organization(auth.uid(), organization_id)
);

CREATE POLICY "Admins can create expenses"
ON public.frais_globaux FOR INSERT
WITH CHECK (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can update expenses"
ON public.frais_globaux FOR UPDATE
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

CREATE POLICY "Admins can delete expenses"
ON public.frais_globaux FOR DELETE
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR public.has_role(auth.uid(), 'admin'))
);

-- 14. Trigger pour mettre à jour updated_at sur organizations
CREATE TRIGGER update_organizations_updated_at
BEFORE UPDATE ON public.organizations
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();