import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Crown, AlertTriangle, Clock, CheckCircle, Lock } from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { useFeatureAccess } from '@/hooks/useFeatureAccess';
import { PLAN_LABELS } from '@/types/subscription';
import { WhatsAppContactButton } from './WhatsAppContactButton';
import { SubscriptionHistory } from './SubscriptionHistory';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

// Fonctionnalités par plan pour l'affichage
const FREE_FEATURES = [
  'Accès au dashboard (lecture seule)',
  'Découverte de l\'interface',
  'Paramètres visibles',
];

const FREE_LOCKED = [
  'Ajout de produits',
  'Ventes',
  'Employés',
  'Bilan / PDF',
  'Synchronisation',
  'Mode hors ligne',
];

const PRO_FEATURES = [
  'Gestion des produits',
  'Enregistrement des ventes',
  'Gestion des employés',
  'Statistiques de base',
  'Mode hors ligne',
  'Synchronisation',
];

const PREMIUM_FEATURES = [
  '✓ Tout le plan Pro',
  'Bilan avancé',
  'Export PDF mensuel/annuel',
  'Statistiques avancées',
  'Multi-utilisateurs avancé',
  'Priorité support',
  '🤖 Intelligence Artificielle (analyse business)',
];

export function SubscriptionStatus() {
  const { subscription, isLoadingSubscription, isExpiringSoon, daysRemaining } = useSubscription();
  const { effectivePlan, isExpired } = useFeatureAccess();

  if (isLoadingSubscription) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-3">
            <div className="h-4 bg-muted rounded w-1/3" />
            <div className="h-8 bg-muted rounded w-1/2" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const planLabel = PLAN_LABELS[subscription?.plan || 'free'];
  const isPaid = subscription?.plan !== 'free' && !isExpired;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Crown className="w-5 h-5" />
            Mon abonnement
          </CardTitle>
          <CardDescription>
            Gérez votre abonnement à BilanClair Pro
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">Plan actuel</span>
            <Badge 
              variant={isPaid ? 'default' : 'secondary'}
              className={subscription?.plan === 'premium' && !isExpired ? 'bg-gradient-to-r from-yellow-500 to-orange-500' : ''}
            >
              {isExpired ? 'Expiré' : planLabel}
            </Badge>
          </div>

          {subscription?.has_subscription && subscription.expires_at && !isExpired && (
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Expire le</span>
              <span className="text-sm font-medium">
                {format(new Date(subscription.expires_at), 'dd MMMM yyyy', { locale: fr })}
              </span>
            </div>
          )}

          {isExpiringSoon && daysRemaining !== undefined && (
            <Alert variant="destructive">
              <AlertTriangle className="h-4 w-4" />
              <AlertTitle>Expiration proche</AlertTitle>
              <AlertDescription>
                Votre abonnement expire dans {daysRemaining} jour{daysRemaining > 1 ? 's' : ''}.
                Contactez le propriétaire pour renouveler.
              </AlertDescription>
            </Alert>
          )}

          {isExpired && (
            <Alert variant="destructive">
              <Clock className="h-4 w-4" />
              <AlertTitle>Abonnement expiré</AlertTitle>
              <AlertDescription>
                Votre abonnement a expiré. Contactez le propriétaire pour renouveler votre accès.
              </AlertDescription>
            </Alert>
          )}

          <div className="pt-4 border-t">
            <WhatsAppContactButton className="w-full" />
          </div>
        </CardContent>
      </Card>

      {/* Historique des abonnements */}
      {subscription?.history && subscription.history.length > 0 && (
        <SubscriptionHistory history={subscription.history} />
      )}

      {/* Plans et tarifs */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Plans disponibles</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Plan Gratuit */}
          <div className={`p-4 rounded-lg border ${effectivePlan === 'free' ? 'border-primary bg-primary/5' : 'border-border'}`}>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold">Plan Gratuit</h4>
              <Badge variant="secondary">0 FCFA</Badge>
            </div>
            <div className="space-y-1 text-sm">
              <p className="text-muted-foreground mb-2">Fonctionnalités incluses :</p>
              {FREE_FEATURES.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>{f}</span>
                </div>
              ))}
              <p className="text-muted-foreground mt-3 mb-2">Fonctionnalités bloquées :</p>
              {FREE_LOCKED.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-muted-foreground">
                  <Lock className="w-3 h-3 text-amber-500" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Plan Pro */}
          <div className={`p-4 rounded-lg border ${effectivePlan === 'pro' ? 'border-primary bg-primary/5' : 'border-border'}`}>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold">Plan Pro</h4>
              <Badge variant="default">2 500 FCFA / mois</Badge>
            </div>
            <div className="space-y-1 text-sm">
              {PRO_FEATURES.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Plan Premium */}
          <div className={`p-4 rounded-lg border-2 ${effectivePlan === 'premium' ? 'border-amber-500 bg-amber-500/5' : 'border-amber-500/50'}`}>
            <div className="flex items-center justify-between mb-2">
              <h4 className="font-semibold flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-500" />
                Plan Premium
              </h4>
              <Badge className="bg-gradient-to-r from-yellow-500 to-orange-500">5 000 FCFA / mois</Badge>
            </div>
            <div className="space-y-1 text-sm">
              {PREMIUM_FEATURES.map((f, i) => (
                <div key={i} className="flex items-center gap-2 text-muted-foreground">
                  <CheckCircle className="w-3 h-3 text-green-500" />
                  <span>{f}</span>
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
