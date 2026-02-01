-- Create function to get products for an organization (validates employee session)
CREATE OR REPLACE FUNCTION public.get_organization_products(_session_token text)
RETURNS TABLE (
  id uuid,
  nom_produit text,
  quantite_achetee integer,
  prix_achat_unitaire numeric,
  frais_lot numeric,
  cout_unitaire_reel numeric,
  prix_vente_prevu numeric,
  date_creation timestamp with time zone,
  a_des_ventes boolean,
  organization_id uuid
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
  FROM public.employee_sessions
  WHERE session_token = _session_token
    AND is_valid = true
    AND expires_at > now();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session invalide ou expirée';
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
    p.organization_id
  FROM public.produits p
  WHERE p.organization_id = _session.organization_id
  ORDER BY p.date_creation DESC;
END;
$$;

-- Create function to get sales for an organization (validates employee session)
CREATE OR REPLACE FUNCTION public.get_organization_sales(_session_token text)
RETURNS TABLE (
  id uuid,
  nom_produit text,
  produit_id uuid,
  quantite_vendue integer,
  prix_vente_unitaire numeric,
  cout_unitaire_reel numeric,
  chiffre_affaires numeric,
  benefice_ligne numeric,
  date date,
  heure time without time zone,
  employee_id uuid,
  employee_name text,
  organization_id uuid,
  created_at timestamp with time zone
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
  FROM public.employee_sessions
  WHERE session_token = _session_token
    AND is_valid = true
    AND expires_at > now();
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Session invalide ou expirée';
  END IF;
  
  -- Return sales for the organization
  RETURN QUERY
  SELECT 
    v.id,
    v.nom_produit,
    v.produit_id,
    v.quantite_vendue,
    v.prix_vente_unitaire,
    v.cout_unitaire_reel,
    v.chiffre_affaires,
    v.benefice_ligne,
    v.date,
    v.heure,
    v.employee_id,
    v.employee_name,
    v.organization_id,
    v.created_at
  FROM public.ventes v
  WHERE v.organization_id = _session.organization_id
  ORDER BY v.date DESC, v.heure DESC;
END;
$$;

-- Create function to create a sale (validates employee session)
CREATE OR REPLACE FUNCTION public.create_employee_sale(
  _session_token text,
  _produit_id uuid,
  _nom_produit text,
  _quantite_vendue integer,
  _prix_vente_unitaire numeric,
  _cout_unitaire_reel numeric,
  _chiffre_affaires numeric,
  _benefice_ligne numeric
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  _session employee_sessions;
  _employee employees;
  _org organizations;
  _sale ventes;
BEGIN
  -- Validate session
  SELECT * INTO _session
  FROM public.employee_sessions
  WHERE session_token = _session_token
    AND is_valid = true
    AND expires_at > now();
  
  IF NOT FOUND THEN
    RETURN json_build_object('error', 'Session invalide ou expirée');
  END IF;
  
  -- Get employee
  SELECT * INTO _employee
  FROM public.employees
  WHERE id = _session.employee_id;
  
  -- Get organization for admin user_id
  SELECT * INTO _org
  FROM public.organizations
  WHERE id = _session.organization_id;
  
  -- Insert sale
  INSERT INTO public.ventes (
    user_id,
    organization_id,
    employee_id,
    employee_name,
    produit_id,
    nom_produit,
    date,
    heure,
    quantite_vendue,
    prix_vente_unitaire,
    cout_unitaire_reel,
    chiffre_affaires,
    benefice_ligne
  ) VALUES (
    _org.admin_user_id,
    _session.organization_id,
    _employee.id,
    _employee.name,
    _produit_id,
    _nom_produit,
    CURRENT_DATE,
    CURRENT_TIME,
    _quantite_vendue,
    _prix_vente_unitaire,
    _cout_unitaire_reel,
    _chiffre_affaires,
    _benefice_ligne
  )
  RETURNING * INTO _sale;
  
  RETURN json_build_object(
    'success', true,
    'sale_id', _sale.id
  );
END;
$$;

-- Enable realtime on produits table for sync
ALTER PUBLICATION supabase_realtime ADD TABLE public.produits;