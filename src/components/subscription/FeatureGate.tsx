import { ReactNode } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Lock, Crown, MessageCircle } from 'lucide-react';
import { useFeatureAccess, FeatureKey, FEATURE_LABELS, FEATURE_MIN_PLAN } from '@/hooks/useFeatureAccess';
import { PLAN_LABELS } from '@/types/subscription';
import { WHATSAPP_URL } from '@/lib/constants';

interface FeatureGateProps {
  feature: FeatureKey;
  children: ReactNode;
  fallback?: ReactNode;
  showFallback?: boolean; // Si true, affiche toujours le fallback même sans children
}

/**
 * Composant qui bloque l'accès aux fonctionnalités selon le plan
 * 
 * LOGIQUE IMPORTANTE:
 * - SUPER ADMIN : accès total, jamais bloqué
 * - EMPLOYÉ : accès total aux fonctionnalités (hérite du plan de son admin)
 * - CLIENT ADMIN : bloqué selon son plan d'abonnement
 * 
 * Usage:
 * <FeatureGate feature="products">
 *   <MonComposantProduits />
 * </FeatureGate>
 */
export function FeatureGate({ 
  feature, 
  children, 
  fallback,
  showFallback = false 
}: FeatureGateProps) {
  const { hasAccess, isLoading, isFreeMode, isExpired, isEmployeeLoggedIn, isSuperAdmin } = useFeatureAccess();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Super admin et employés ont toujours accès
  if (isSuperAdmin || isEmployeeLoggedIn || hasAccess(feature)) {
    return <>{children}</>;
  }

  // Afficher le fallback personnalisé si fourni
  if (fallback) {
    return <>{fallback}</>;
  }

  // Message par défaut pour fonctionnalité bloquée (CLIENT ADMIN uniquement)
  const requiredPlan = FEATURE_MIN_PLAN[feature];
  const featureLabel = FEATURE_LABELS[feature];
  const planLabel = PLAN_LABELS[requiredPlan];

  return (
    <LockedFeatureCard 
      featureLabel={featureLabel}
      planLabel={planLabel}
      isExpired={isExpired}
    />
  );
}

interface LockedFeatureCardProps {
  featureLabel: string;
  planLabel: string;
  isExpired?: boolean;
}

export function LockedFeatureCard({ featureLabel, planLabel, isExpired }: LockedFeatureCardProps) {
  const handleContactClick = () => {
    window.open(WHATSAPP_URL, '_blank');
  };

  return (
    <Card className="border-dashed border-2 border-amber-500/30 bg-amber-500/5">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="w-16 h-16 rounded-full bg-amber-500/20 flex items-center justify-center mb-4">
          <Lock className="w-8 h-8 text-amber-500" />
        </div>
        
        <h3 className="text-lg font-semibold mb-2">
          {featureLabel}
        </h3>
        
        <p className="text-muted-foreground mb-4 max-w-sm">
          {isExpired 
            ? `Votre abonnement a expiré. Contactez le propriétaire pour renouveler et accéder à cette fonctionnalité.`
            : `Cette fonctionnalité est réservée au plan ${planLabel} ou supérieur.`
          }
        </p>

        <div className="flex items-center gap-2 mb-6">
          <Crown className="w-4 h-4 text-amber-500" />
          <span className="text-sm font-medium">
            Plan requis : <span className="text-amber-600">{planLabel}</span>
          </span>
        </div>

        <Button 
          onClick={handleContactClick}
          className="bg-green-600 hover:bg-green-700"
        >
          <MessageCircle className="w-4 h-4 mr-2" />
          Discuter avec le propriétaire
        </Button>
      </CardContent>
    </Card>
  );
}

/**
 * Bannière compacte pour les fonctionnalités verrouillées
 * Ne s'affiche PAS pour les employés ni le super admin
 */
export function LockedFeatureBanner({ feature }: { feature: FeatureKey }) {
  const { hasAccess, isEmployeeLoggedIn, isSuperAdmin } = useFeatureAccess();
  
  // Employés et super admin ne voient jamais cette bannière
  if (isSuperAdmin || isEmployeeLoggedIn || hasAccess(feature)) return null;

  const requiredPlan = FEATURE_MIN_PLAN[feature];
  const planLabel = PLAN_LABELS[requiredPlan];

  return (
    <div className="flex items-center gap-2 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-sm">
      <Lock className="w-4 h-4 text-amber-500" />
      <span className="text-muted-foreground">
        Fonctionnalité réservée au plan <span className="font-medium text-amber-600">{planLabel}</span>
      </span>
      <a 
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="ml-auto text-green-600 hover:text-green-700 font-medium flex items-center gap-1"
      >
        <MessageCircle className="w-3 h-3" />
        Contact
      </a>
    </div>
  );
}
