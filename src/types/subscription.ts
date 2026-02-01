// Types d'abonnement - UNIQUEMENT Pro et Premium (+ free pour les non-abonnés)
export type SubscriptionPlan = 'free' | 'pro' | 'premium';
export type AccessCodeStatus = 'unused' | 'used' | 'expired';
export type CodeGenerationMode = 'manual' | 'automatic';

export interface AccessCode {
  id: string;
  code: string;
  plan: SubscriptionPlan;
  duration_days: number;
  duration_months: number;
  price_fcfa: number;
  status: AccessCodeStatus;
  generation_mode: CodeGenerationMode;
  created_at: string;
  used_at: string | null;
  expires_at: string | null;
  used_by_user_id: string | null;
  used_by_email?: string | null;
  created_by_user_id: string;
  notes?: string;
}

export interface UserSubscription {
  id: string;
  user_id: string;
  access_code_id: string | null;
  plan: SubscriptionPlan;
  starts_at: string;
  expires_at: string | null;
  is_active: boolean;
  created_at: string;
}

export interface SubscriptionPeriod {
  id: string;
  plan: SubscriptionPlan;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

export interface SubscriptionStatus {
  has_subscription: boolean;
  plan: SubscriptionPlan;
  is_expired?: boolean;
  expired_at?: string;
  expires_at?: string;
  starts_at?: string;
  days_remaining?: number;
  expiring_soon?: boolean;
  history?: SubscriptionPeriod[];
}

// ==========================================
// PRIX OFFICIELS (conformes aux spécifications)
// ==========================================
// Plan Pro : 2 500 FCFA / mois
// Plan Premium : 5 000 FCFA / mois
export const PLAN_PRICES: Record<SubscriptionPlan, number> = {
  free: 0,
  pro: 2500,
  premium: 5000,
};

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  free: 'Gratuit',
  pro: 'Pro',
  premium: 'Premium',
};

export const PLAN_FEATURES: Record<SubscriptionPlan, string[]> = {
  free: [
    'Accès au Dashboard',
    'Calculatrice',
  ],
  pro: [
    'Gestion des produits',
    'Enregistrement des ventes',
    'Gestion des employés',
    'Statistiques détaillées',
    'Catégories produits',
    'Mode hors-ligne',
    'Bilan & rapports',
  ],
  premium: [
    'Tout de Pro +',
    'Intelligence Artificielle',
    'Bilan avancé & export PDF',
    'Module Dépenses',
    'Portefeuille temps réel',
    'Support prioritaire',
  ],
};

// ==========================================
// DURÉES OFFICIELLES
// ==========================================
// 1 mois, 3 mois, 6 mois, 1 an
export const DURATION_OPTIONS = [
  { value: 30, label: '1 mois', months: 1 },
  { value: 90, label: '3 mois', months: 3 },
  { value: 180, label: '6 mois', months: 6 },
  { value: 365, label: '1 an', months: 12 },
];

// Calculer le prix total pour une durée donnée EN MOIS
export function calculatePrice(plan: SubscriptionPlan, durationMonths: number): number {
  const monthlyPrice = PLAN_PRICES[plan];
  // Simple multiplication : prix mensuel × nombre de mois
  return monthlyPrice * durationMonths;
}
