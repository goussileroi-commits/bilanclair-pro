import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Clock, CheckCircle, XCircle } from 'lucide-react';
import { format, isBefore, isAfter } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PLAN_LABELS, SubscriptionPlan } from '@/types/subscription';

interface SubscriptionPeriod {
  id: string;
  plan: SubscriptionPlan;
  starts_at: string;
  ends_at: string;
  created_at: string;
}

interface SubscriptionHistoryProps {
  history: SubscriptionPeriod[];
}

export function SubscriptionHistory({ history }: SubscriptionHistoryProps) {
  if (!history || history.length === 0) {
    return null;
  }

  const now = new Date();

  const getStatus = (period: SubscriptionPeriod) => {
    const startDate = new Date(period.starts_at);
    const endDate = new Date(period.ends_at);

    if (isBefore(now, startDate)) {
      return { label: 'À venir', variant: 'outline' as const, icon: Clock };
    }
    if (isAfter(now, endDate)) {
      return { label: 'Expiré', variant: 'secondary' as const, icon: XCircle };
    }
    return { label: 'Actif', variant: 'default' as const, icon: CheckCircle };
  };

  const getPlanStyle = (plan: SubscriptionPlan) => {
    switch (plan) {
      case 'premium':
        return 'bg-gradient-to-r from-yellow-500 to-orange-500 text-white';
      case 'pro':
        return 'bg-primary text-primary-foreground';
      default:
        return '';
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Calendar className="w-4 h-4" />
          Historique des abonnements
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {history.map((period) => {
            const status = getStatus(period);
            const StatusIcon = status.icon;
            const isActive = status.label === 'Actif';

            return (
              <div
                key={period.id}
                className={`p-3 rounded-lg border ${
                  isActive ? 'border-primary bg-primary/5' : 'border-border'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge className={getPlanStyle(period.plan)}>
                      {PLAN_LABELS[period.plan]}
                    </Badge>
                    <Badge variant={status.variant} className="text-xs">
                      <StatusIcon className="w-3 h-3 mr-1" />
                      {status.label}
                    </Badge>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  <span>
                    {format(new Date(period.starts_at), 'dd MMM yyyy', { locale: fr })}
                  </span>
                  <span className="mx-2">→</span>
                  <span>
                    {format(new Date(period.ends_at), 'dd MMM yyyy', { locale: fr })}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
