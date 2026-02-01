-- Drop the existing function first
DROP FUNCTION IF EXISTS public.get_organization_products(text);

-- Create categories table
CREATE TABLE IF NOT EXISTS public.categories (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID,
  nom TEXT NOT NULL,
  couleur TEXT NOT NULL DEFAULT '#6366f1',
  icone TEXT DEFAULT 'Package',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if they exist (from previous partial migration)
DROP POLICY IF EXISTS "Organization members can view categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can create categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can update categories" ON public.categories;
DROP POLICY IF EXISTS "Admins can delete categories" ON public.categories;

-- RLS policies for categories
CREATE POLICY "Organization members can view categories" 
ON public.categories 
FOR SELECT 
USING (
  (organization_id IS NULL AND auth.uid() = user_id) 
  OR belongs_to_organization(auth.uid(), organization_id)
);

CREATE POLICY "Admins can create categories" 
ON public.categories 
FOR INSERT 
WITH CHECK (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR has_role(auth.uid(), 'admin'::app_role))
);

CREATE POLICY "Admins can update categories" 
ON public.categories 
FOR UPDATE 
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR has_role(auth.uid(), 'admin'::app_role))
);

CREATE POLICY "Admins can delete categories" 
ON public.categories 
FOR DELETE 
USING (
  auth.uid() = user_id 
  AND (organization_id IS NULL OR has_role(auth.uid(), 'admin'::app_role))
);

-- Add category_id column to produits table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'produits' AND column_name = 'category_id'
  ) THEN
    ALTER TABLE public.produits 
    ADD COLUMN category_id UUID REFERENCES public.categories(id) ON DELETE SET NULL;
  END IF;
END $$;

-- Add barcode column to produits table if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'produits' AND column_name = 'barcode'
  ) THEN
    ALTER TABLE public.produits ADD COLUMN barcode TEXT;
  END IF;
END $$;

-- Create index for faster barcode lookups
CREATE INDEX IF NOT EXISTS idx_produits_barcode ON public.produits(barcode) WHERE barcode IS NOT NULL;

-- Create function to get products by barcode
CREATE OR REPLACE FUNCTION public.get_product_by_barcode(_barcode text, _org_id uuid DEFAULT NULL)
RETURNS TABLE(
  id uuid,
  nom_produit text,
  prix_vente_prevu numeric,
  cout_unitaire_reel numeric,
  quantite_achetee integer,
  barcode text,
  category_id uuid
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    p.id,
    p.nom_produit,
    p.prix_vente_prevu,
    p.cout_unitaire_reel,
    p.quantite_achetee,
    p.barcode,
    p.category_id
  FROM produits p
  WHERE p.barcode = _barcode
    AND (
      (_org_id IS NULL AND p.user_id = auth.uid())
      OR p.organization_id = _org_id
    )
  LIMIT 1;
END;
$$;

-- Recreate get_organization_products to include category_id and barcode
CREATE OR REPLACE FUNCTION public.get_organization_products(_session_token text)
RETURNS TABLE(
  id uuid,
  nom_produit text,
  quantite_achetee integer,
  prix_achat_unitaire numeric,
  frais_lot numeric,
  cout_unitaire_reel numeric,
  prix_vente_prevu numeric,
  date_creation timestamp with time zone,
  a_des_ventes boolean,
  organization_id uuid,
  category_id uuid,
  barcode text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _session employee_sessions;
BEGIN
  -- Validate session
  SELECT * INTO _session
  FROM employee_sessions es
  WHERE es.session_token = _session_token
    AND es.is_valid = true
    AND es.expires_at > now();
  
  IF NOT FOUND THEN
    RETURN;
  END IF;
  
  -- Return products for the organization
  RETURN QUERY
  SELECT 
    p.id,
    p.nom_produit,
    p.quantite_achetee,
    p.prix_achat_unitaire,
    p.frais_lot,
    p.cout_unitaire_reel,
    p.prix_vente_prevu,
    p.date_creation,
    p.a_des_ventes,
    p.organization_id,
    p.category_id,
    p.barcode
  FROM produits p
  WHERE p.organization_id = _session.organization_id
  ORDER BY p.nom_produit;
END;
$$;