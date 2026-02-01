import { useSubscription } from './useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { SubscriptionPlan } from '@/types/subscription';

// Email du super admin - centralisé
const SUPER_ADMIN_EMAIL = 'goussileroi@gmail.com';

export type FeatureKey = 
  | 'products'        // Gestion produits
  | 'sales'           // Ventes
  | 'employees'       // Employés
  | 'basic_stats'     // Statistiques de base
  | 'offline_mode'    // Mode hors ligne
  | 'sync'            // Synchronisation
  | 'advanced_bilan'  // Bilan avancé
  | 'pdf_export'      // Export PDF
  | 'advanced_stats'  // Statistiques avancées
  | 'multi_users'     // Multi-utilisateurs avancé
  | 'categories';     // Gestion catégories

// Définir les fonctionnalités par plan (seulement Free, Pro, Premium)
const PLAN_FEATURES: Record<SubscriptionPlan, FeatureKey[]> = {
  free: [
    // Plan gratuit : accès limité dashboard + calculatrice uniquement
  ],
  pro: [
    'products',
    'sales',
    'employees',
    'basic_stats',
    'offline_mode',
    'sync',
    'categories',
  ],
  premium: [
    'products',
    'sales',
    'employees',
    'basic_stats',
    'offline_mode',
    'sync',
    'advanced_bilan',
    'pdf_export',
    'advanced_stats',
    'multi_users',
    'categories',
  ],
};

// Labels pour l'interface
export const FEATURE_LABELS: Record<FeatureKey, string> = {
  products: 'Gestion des produits',
  sales: 'Ventes',
  employees: 'Gestion des employés',
  basic_stats: 'Statistiques de base',
  offline_mode: 'Mode hors ligne',
  sync: 'Synchronisation',
  advanced_bilan: 'Bilan avancé',
  pdf_export: 'Export PDF',
  advanced_stats: 'Statistiques avancées',
  multi_users: 'Multi-utilisateurs avancé',
  categories: 'Gestion des catégories',
};

// Plan minimum requis pour chaque fonctionnalité (Pro ou Premium)
export const FEATURE_MIN_PLAN: Record<FeatureKey, SubscriptionPlan> = {
  products: 'pro',
  sales: 'pro',
  basic_stats: 'pro',
  offline_mode: 'pro',
  employees: 'pro',
  sync: 'pro',
  categories: 'pro',
  advanced_bilan: 'premium',
  pdf_export: 'premium',
  advanced_stats: 'premium',
  multi_users: 'premium',
};

export function useFeatureAccess() {
  // IMPORTANT: Tous les hooks doivent être appelés au même niveau, sans condition
  const { user } = useAuth();
  const { subscription, isLoadingSubscription, isPro, isPremium } = useSubscription();
  const { isEmployeeLoggedIn } = useEmployeeSession();
  
  // Vérification super admin basée sur l'email - sans hook supplémentaire
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  const currentPlan: SubscriptionPlan = subscription?.plan || 'free';
  const isExpired = subscription?.is_expired === true;
  
  // Si l'abonnement a expiré, on traite comme "free"
  const effectivePlan: SubscriptionPlan = isExpired ? 'free' : currentPlan;

  /**
   * LOGIQUE CRITIQUE :
   * - Les EMPLOYÉS ont TOUJOURS accès aux fonctionnalités (car leur admin a payé s'ils peuvent se connecter)
   * - Les SUPER ADMIN ont TOUJOURS accès à tout
   * - Les CLIENT ADMIN sont limités selon leur plan d'abonnement
   */
  const hasAccess = (feature: FeatureKey): boolean => {
    // Super admin bypass - accès total
    if (isSuperAdmin) return true;
    
    // EMPLOYÉ CONNECTÉ : toujours accès aux fonctionnalités
    // Si un employé peut se connecter, cela signifie que son admin a une organisation active
    // L'employé hérite des droits de son organisation
    if (isEmployeeLoggedIn) return true;
    
    if (isLoadingSubscription) return false;
    return PLAN_FEATURES[effectivePlan].includes(feature);
  };

  /**
   * Retourne le plan minimum requis pour une fonctionnalité
   */
  const getRequiredPlan = (feature: FeatureKey): SubscriptionPlan => {
    return FEATURE_MIN_PLAN[feature];
  };

  /**
   * Vérifie si l'utilisateur est un CLIENT ADMIN (pas employé, pas super admin)
   * C'est-à-dire un propriétaire d'entreprise avec un plan (gratuit ou payant)
   */
  const isClientAdmin = user && !isEmployeeLoggedIn && !isSuperAdmin;

  /**
   * Vérifie si l'utilisateur est en mode gratuit (sans accès aux fonctionnalités)
   * Le super admin n'est jamais en mode gratuit
   * Les employés ne sont jamais en mode gratuit (héritent du plan de leur admin)
   */
  const isFreeMode = !isSuperAdmin && !isEmployeeLoggedIn && effectivePlan === 'free';

  /**
   * Vérifie plusieurs fonctionnalités à la fois
   */
  const hasAccessToAny = (features: FeatureKey[]): boolean => {
    if (isSuperAdmin || isEmployeeLoggedIn) return true;
    return features.some(f => hasAccess(f));
  };

  const hasAccessToAll = (features: FeatureKey[]): boolean => {
    if (isSuperAdmin || isEmployeeLoggedIn) return true;
    return features.every(f => hasAccess(f));
  };

  return {
    currentPlan,
    effectivePlan,
    isExpired,
    isFreeMode,
    isSuperAdmin,
    isEmployeeLoggedIn,
    isClientAdmin,
    isPro: isSuperAdmin || isEmployeeLoggedIn || isPro,
    isPremium: isSuperAdmin || isEmployeeLoggedIn || isPremium,
    isLoading: isLoadingSubscription,
    hasAccess,
    getRequiredPlan,
    hasAccessToAny,
    hasAccessToAll,
    FEATURE_LABELS,
    FEATURE_MIN_PLAN,
  };
}
