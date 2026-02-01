import { useMemo } from 'react';
import { 
  Package, 
  ShoppingCart, 
  BarChart3, 
  Calculator, 
  Settings, 
  Users, 
  LayoutDashboard, 
  Download,
  Utensils,
  ClipboardList,
  Pill,
  Truck,
  Wrench,
  FileText,
  CreditCard,
  Shirt,
  Palette,
  Wallet,
  LucideIcon
} from 'lucide-react';
import { BusinessType } from '@/types';
import { useBusinessFeatures } from './useBusinessFeatures';

export interface NavItem {
  to: string;
  icon: LucideIcon;
  label: string;
  labelShort?: string; // Pour mobile
  adminOnly?: boolean;
}

// Navigation par défaut (commerce général) - avec Dépenses
const DEFAULT_NAV: NavItem[] = [
  { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
  { to: '/produits', icon: Package, label: 'Produits', adminOnly: true },
  { to: '/ventes', icon: ShoppingCart, label: 'Ventes', labelShort: 'Ventes' },
  { to: '/depenses', icon: Wallet, label: 'Dépenses', labelShort: 'Dépenses', adminOnly: true },
  { to: '/bilan', icon: BarChart3, label: 'Bilan', adminOnly: true },
  { to: '/employees-stats', icon: Users, label: 'Stats Employés', labelShort: 'Stats', adminOnly: true },
  { to: '/calculatrice', icon: Calculator, label: 'Calculatrice', labelShort: 'Calc' },
  { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
];

// Navigation par métier
const BUSINESS_NAV: Record<BusinessType, NavItem[]> = {
  // Commerce général
  commerce_general: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
    { to: '/produits', icon: Package, label: 'Produits', adminOnly: true },
    { to: '/ventes', icon: ShoppingCart, label: 'Ventes' },
    { to: '/depenses', icon: Wallet, label: 'Dépenses', adminOnly: true },
    { to: '/bilan', icon: BarChart3, label: 'Rapports', adminOnly: true },
    { to: '/employees-stats', icon: Users, label: 'Équipe', labelShort: 'Stats', adminOnly: true },
    { to: '/calculatrice', icon: Calculator, label: 'Calculatrice', labelShort: 'Calc' },
    { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
  ],
  
  // Boutique de vêtements
  boutique_vetements: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
    { to: '/produits', icon: Shirt, label: 'Articles', adminOnly: true },
    { to: '/ventes', icon: ShoppingCart, label: 'Ventes' },
    { to: '/depenses', icon: Wallet, label: 'Dépenses', adminOnly: true },
    { to: '/bilan', icon: BarChart3, label: 'Rapports', adminOnly: true },
    { to: '/employees-stats', icon: Users, label: 'Équipe', labelShort: 'Stats', adminOnly: true },
    { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
  ],
  
  // Restaurant / Bar
  restaurant_bar: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
    { to: '/produits', icon: Utensils, label: 'Menu', adminOnly: true },
    { to: '/ventes', icon: ClipboardList, label: 'Commandes' },
    { to: '/depenses', icon: Wallet, label: 'Dépenses', adminOnly: true },
    { to: '/bilan', icon: BarChart3, label: 'Rapports', adminOnly: true },
    { to: '/employees-stats', icon: Users, label: 'Équipe', labelShort: 'Stats', adminOnly: true },
    { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
  ],
  
  // Pharmacie
  pharmacie: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
    { to: '/produits', icon: Pill, label: 'Médicaments', adminOnly: true },
    { to: '/ventes', icon: ShoppingCart, label: 'Ventes' },
    { to: '/depenses', icon: Wallet, label: 'Dépenses', adminOnly: true },
    { to: '/bilan', icon: BarChart3, label: 'Rapports', adminOnly: true },
    { to: '/employees-stats', icon: Users, label: 'Équipe', labelShort: 'Stats', adminOnly: true },
    { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
  ],
  
  // Services / Prestations
  services: [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard', adminOnly: true },
    { to: '/produits', icon: Wrench, label: 'Services', adminOnly: true },
    { to: '/ventes', icon: FileText, label: 'Prestations' },
    { to: '/depenses', icon: Wallet, label: 'Dépenses', adminOnly: true },
    { to: '/bilan', icon: BarChart3, label: 'Rapports', adminOnly: true },
    { to: '/employees-stats', icon: Users, label: 'Équipe', labelShort: 'Stats', adminOnly: true },
    { to: '/parametres', icon: Settings, label: 'Paramètres', labelShort: 'Params', adminOnly: true },
  ],
};

export const useBusinessNavigation = () => {
  const { businessType } = useBusinessFeatures();
  
  const navItems = useMemo(() => {
    if (!businessType) {
      return DEFAULT_NAV;
    }
    return BUSINESS_NAV[businessType] || DEFAULT_NAV;
  }, [businessType]);
  
  return { navItems, businessType };
};

// Pour obtenir la navigation filtrée selon le rôle utilisateur
export const getFilteredNavItems = (
  navItems: NavItem[],
  isAdmin: boolean,
  isEmployeeLoggedIn: boolean
): NavItem[] => {
  const showAdminItems = isAdmin && !isEmployeeLoggedIn;
  
  return navItems.filter(item => {
    if (item.adminOnly) {
      return showAdminItems;
    }
    return true;
  });
};
