export interface Produit {
  id: string;
  user_id: string;
  organization_id?: string | null;
  nom_produit: string;
  prix_achat_unitaire: number;
  frais_lot: number;
  quantite_achetee: number;
  cout_unitaire_reel: number;
  prix_vente_prevu: number;
  a_des_ventes: boolean;
  date_creation: string;
  updated_at: string;
  category_id?: string | null;
  barcode?: string | null;
  image_url?: string | null;
  expiration_date?: string | null;
}

export interface Category {
  id: string;
  user_id: string;
  organization_id: string | null;
  nom: string;
  couleur: string;
  icone: string;
  created_at: string;
}

export interface Vente {
  id: string;
  user_id: string;
  organization_id?: string | null;
  produit_id: string | null;
  nom_produit: string;
  date: string;
  heure: string;
  quantite_vendue: number;
  cout_unitaire_reel: number;
  prix_vente_unitaire: number;
  chiffre_affaires: number;
  benefice_ligne: number;
  employee_id?: string | null;
  employee_name?: string | null;
  created_at: string;
}

export interface FraisGlobal {
  id: string;
  user_id: string;
  organization_id?: string | null;
  description: string;
  montant: number;
  date: string;
  type: 'transport' | 'taxes' | 'divers' | 'autre';
  created_at: string;
}

export type BusinessType = 
  | 'commerce_general' 
  | 'boutique_vetements' 
  | 'restaurant_bar' 
  | 'pharmacie' 
  | 'services';

export const BUSINESS_TYPES: { value: BusinessType; label: string; description: string; icon: string }[] = [
  { value: 'commerce_general', label: 'Commerce général', description: 'Boutique, épicerie, superette...', icon: 'Store' },
  { value: 'boutique_vetements', label: 'Boutique de vêtements', description: 'Mode, accessoires, chaussures...', icon: 'Shirt' },
  { value: 'restaurant_bar', label: 'Restaurant / Bar', description: 'Restaurant, café, bar, fast-food...', icon: 'UtensilsCrossed' },
  { value: 'pharmacie', label: 'Pharmacie', description: 'Médicaments, parapharmacie...', icon: 'Pill' },
  { value: 'services', label: 'Prestations de services', description: 'Coiffure, pressing, réparation...', icon: 'Wrench' },
];

export interface Organization {
  id: string;
  name: string;
  admin_user_id: string;
  employee_code: string;
  employee_password?: string | null;
  business_type: BusinessType;
  owner_name?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Employee {
  id: string;
  organization_id: string;
  name: string;
  created_at: string;
  last_login: string | null;
  is_active: boolean;
}

export interface UserRole {
  id: string;
  user_id: string;
  organization_id: string;
  role: 'admin' | 'employee';
  created_at: string;
}

export interface Invitation {
  id: string;
  organization_id: string;
  email: string;
  token: string;
  status: 'pending' | 'accepted' | 'expired';
  invited_by: string;
  created_at: string;
  expires_at: string;
}

export interface BilanData {
  chiffreAffaires: number;
  totalFrais: number;
  beneficeNet: number;
  nombreVentes: number;
}

export type TypeFrais = 'transport' | 'taxes' | 'divers' | 'autre';
export type AppRole = 'admin' | 'employee';
