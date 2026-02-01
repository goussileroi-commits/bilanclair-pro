-- Ajouter la colonne image_url à la table produits pour stocker les photos des produits
ALTER TABLE public.produits 
ADD COLUMN IF NOT EXISTS image_url TEXT DEFAULT NULL;