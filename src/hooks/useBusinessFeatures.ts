import { useMemo } from 'react';
import { BusinessType } from '@/types';
import { useOrganization } from './useOrganization';

export interface BusinessFeatures {
  // Gestion du stock
  showStock: boolean;
  showStockAlerts: boolean;
  showRestock: boolean;
  
  // Prix et coûts
  showPurchasePrice: boolean;
  showMargin: boolean;
  showLotFees: boolean;
  
  // Ventes
  showQuantity: boolean;
  
  // Spécifique restaurant
  showOrders: boolean;
  showTables: boolean;
  
  // Spécifique services
  showAppointments: boolean;
  showDuration: boolean;
  
  // Labels personnalisés
  productLabel: string;
  productLabelPlural: string;
  saleLabel: string;
  saleLabelPlural: string;
  stockLabel: string;
  addProductLabel: string;
  
  // Description du métier
  businessDescription: string;
}

const DEFAULT_FEATURES: BusinessFeatures = {
  showStock: true,
  showStockAlerts: true,
  showRestock: true,
  showPurchasePrice: true,
  showMargin: true,
  showLotFees: true,
  showQuantity: true,
  showOrders: false,
  showTables: false,
  showAppointments: false,
  showDuration: false,
  productLabel: 'Produit',
  productLabelPlural: 'Produits',
  saleLabel: 'Vente',
  saleLabelPlural: 'Ventes',
  stockLabel: 'Stock',
  addProductLabel: 'Ajouter un produit',
  businessDescription: 'Gérez votre activité',
};

const BUSINESS_FEATURES: Record<BusinessType, Partial<BusinessFeatures>> = {
  commerce_general: {
    showStock: true,
    showStockAlerts: true,
    showRestock: true,
    showPurchasePrice: true,
    showMargin: true,
    showLotFees: true,
    showQuantity: true,
    productLabel: 'Produit',
    productLabelPlural: 'Produits',
    saleLabel: 'Vente',
    saleLabelPlural: 'Ventes',
    stockLabel: 'Stock',
    addProductLabel: 'Ajouter un produit',
    businessDescription: 'Gérez votre boutique et suivez vos ventes',
  },
  boutique_vetements: {
    showStock: true,
    showStockAlerts: true,
    showRestock: true,
    showPurchasePrice: true,
    showMargin: true,
    showLotFees: true,
    showQuantity: true,
    productLabel: 'Article',
    productLabelPlural: 'Articles',
    saleLabel: 'Vente',
    saleLabelPlural: 'Ventes',
    stockLabel: 'Stock',
    addProductLabel: 'Ajouter un article',
    businessDescription: 'Gérez votre boutique de mode',
  },
  restaurant_bar: {
    showStock: true,
    showStockAlerts: true,
    showRestock: true,
    showPurchasePrice: true,
    showMargin: true,
    showLotFees: true,
    showQuantity: true,
    showOrders: true,
    showTables: true,
    productLabel: 'Plat / Boisson',
    productLabelPlural: 'Menu',
    saleLabel: 'Commande',
    saleLabelPlural: 'Commandes',
    stockLabel: 'Ingrédients',
    addProductLabel: 'Ajouter au menu',
    businessDescription: 'Gérez votre restaurant ou bar',
  },
  pharmacie: {
    showStock: true,
    showStockAlerts: true,
    showRestock: true,
    showPurchasePrice: true,
    showMargin: true,
    showLotFees: true,
    showQuantity: true,
    productLabel: 'Médicament',
    productLabelPlural: 'Médicaments',
    saleLabel: 'Vente',
    saleLabelPlural: 'Ventes',
    stockLabel: 'Stock',
    addProductLabel: 'Ajouter un médicament',
    businessDescription: 'Gérez votre pharmacie',
  },
  services: {
    showStock: false,
    showStockAlerts: false,
    showRestock: false,
    showPurchasePrice: false,
    showMargin: false,
    showLotFees: false,
    showQuantity: false,
    showAppointments: true,
    showDuration: true,
    productLabel: 'Prestation',
    productLabelPlural: 'Prestations',
    saleLabel: 'Prestation',
    saleLabelPlural: 'Prestations',
    stockLabel: '',
    addProductLabel: 'Ajouter une prestation',
    businessDescription: 'Gérez vos prestations de services',
  },
};

export const useBusinessFeatures = (): BusinessFeatures & { businessType: BusinessType | null } => {
  const { organization } = useOrganization();
  
  const features = useMemo(() => {
    const businessType = organization?.business_type || null;
    
    if (!businessType) {
      return { ...DEFAULT_FEATURES, businessType: null };
    }
    
    const businessFeatures = BUSINESS_FEATURES[businessType] || {};
    
    return {
      ...DEFAULT_FEATURES,
      ...businessFeatures,
      businessType,
    };
  }, [organization?.business_type]);
  
  return features;
};

// Export pour utilisation sans hook (dans les composants non-React)
export const getBusinessFeatures = (businessType: BusinessType | null): BusinessFeatures => {
  if (!businessType) return DEFAULT_FEATURES;
  return { ...DEFAULT_FEATURES, ...BUSINESS_FEATURES[businessType] };
};
