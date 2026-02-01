-- Créer le type enum pour les types de frais
CREATE TYPE public.type_frais AS ENUM ('transport', 'taxes', 'divers', 'autre');

-- Table des profils utilisateurs
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  email TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  theme_color TEXT DEFAULT 'blue'
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs peuvent voir leur propre profil"
ON public.profiles FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent créer leur propre profil"
ON public.profiles FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent modifier leur propre profil"
ON public.profiles FOR UPDATE
USING (auth.uid() = user_id);

-- Trigger pour créer un profil automatiquement à l'inscription
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (user_id, email)
  VALUES (NEW.id, NEW.email);
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Table des produits
CREATE TABLE public.produits (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  nom_produit TEXT NOT NULL,
  prix_achat_unitaire DECIMAL(12, 2) NOT NULL DEFAULT 0,
  frais_lot DECIMAL(12, 2) NOT NULL DEFAULT 0,
  quantite_achetee INTEGER NOT NULL DEFAULT 1,
  cout_unitaire_reel DECIMAL(12, 2) NOT NULL DEFAULT 0,
  prix_vente_prevu DECIMAL(12, 2) NOT NULL DEFAULT 0,
  a_des_ventes BOOLEAN NOT NULL DEFAULT false,
  date_creation TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.produits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs peuvent voir leurs produits"
ON public.produits FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent créer leurs produits"
ON public.produits FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent modifier leurs produits"
ON public.produits FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent supprimer leurs produits"
ON public.produits FOR DELETE
USING (auth.uid() = user_id);

-- Table des ventes
CREATE TABLE public.ventes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  produit_id UUID REFERENCES public.produits(id) ON DELETE SET NULL,
  nom_produit TEXT NOT NULL,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  heure TIME NOT NULL DEFAULT CURRENT_TIME,
  quantite_vendue INTEGER NOT NULL DEFAULT 1,
  cout_unitaire_reel DECIMAL(12, 2) NOT NULL DEFAULT 0,
  prix_vente_unitaire DECIMAL(12, 2) NOT NULL DEFAULT 0,
  chiffre_affaires DECIMAL(12, 2) NOT NULL DEFAULT 0,
  benefice_ligne DECIMAL(12, 2) NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.ventes ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs peuvent voir leurs ventes"
ON public.ventes FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent créer leurs ventes"
ON public.ventes FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent modifier leurs ventes"
ON public.ventes FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent supprimer leurs ventes"
ON public.ventes FOR DELETE
USING (auth.uid() = user_id);

-- Table des frais globaux
CREATE TABLE public.frais_globaux (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  montant DECIMAL(12, 2) NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  type type_frais NOT NULL DEFAULT 'divers',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

ALTER TABLE public.frais_globaux ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Les utilisateurs peuvent voir leurs frais"
ON public.frais_globaux FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent créer leurs frais"
ON public.frais_globaux FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent modifier leurs frais"
ON public.frais_globaux FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Les utilisateurs peuvent supprimer leurs frais"
ON public.frais_globaux FOR DELETE
USING (auth.uid() = user_id);

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers pour updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_produits_updated_at
  BEFORE UPDATE ON public.produits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Fonction pour marquer un produit comme ayant des ventes
CREATE OR REPLACE FUNCTION public.mark_product_as_sold()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  UPDATE public.produits
  SET a_des_ventes = true
  WHERE id = NEW.produit_id AND a_des_ventes = false;
  RETURN NEW;
END;
$$;

CREATE TRIGGER on_vente_created
  AFTER INSERT ON public.ventes
  FOR EACH ROW EXECUTE FUNCTION public.mark_product_as_sold();