import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { AlertTriangle, Calendar, Pill, Clock } from 'lucide-react';
import { formatDate } from '@/utils/formatters';
import { cn } from '@/lib/utils';

interface ExpiringProduct {
  id: string;
  nom_produit: string;
  expirationDate: Date;
  quantite: number;
}

interface PharmacyExpirationAlertProps {
  products: ExpiringProduct[];
}

const getDaysUntilExpiration = (date: Date): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expDate = new Date(date);
  expDate.setHours(0, 0, 0, 0);
  const diffTime = expDate.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

const getExpirationStatus = (days: number) => {
  if (days < 0) return { label: 'Expiré', color: 'destructive', urgent: true };
  if (days === 0) return { label: 'Expire aujourd\'hui', color: 'destructive', urgent: true };
  if (days <= 7) return { label: `${days} jour${days > 1 ? 's' : ''}`, color: 'destructive', urgent: true };
  if (days <= 30) return { label: `${days} jours`, color: 'secondary', urgent: false };
  if (days <= 90) return { label: `${Math.floor(days / 30)} mois`, color: 'outline', urgent: false };
  return { label: 'OK', color: 'default', urgent: false };
};

export const PharmacyExpirationAlert: React.FC<PharmacyExpirationAlertProps> = ({
  products,
}) => {
  const sortedProducts = [...products].sort((a, b) => {
    const daysA = getDaysUntilExpiration(a.expirationDate);
    const daysB = getDaysUntilExpiration(b.expirationDate);
    return daysA - daysB;
  });

  const urgentProducts = sortedProducts.filter(
    p => getDaysUntilExpiration(p.expirationDate) <= 30
  );

  if (urgentProducts.length === 0) {
    return (
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Calendar className="w-5 h-5 text-primary" />
            Dates d'expiration
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Aucun médicament n'expire dans les 30 prochains jours.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {urgentProducts.some(p => getDaysUntilExpiration(p.expirationDate) <= 7) && (
        <Alert variant="destructive">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Attention !</AlertTitle>
          <AlertDescription>
            {urgentProducts.filter(p => getDaysUntilExpiration(p.expirationDate) <= 7).length} médicament(s) 
            expire(nt) dans les 7 prochains jours.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base flex items-center gap-2">
            <Clock className="w-5 h-5 text-warning" />
            Médicaments à surveiller
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="divide-y">
            {urgentProducts.map((product) => {
              const days = getDaysUntilExpiration(product.expirationDate);
              const status = getExpirationStatus(days);
              
              return (
                <div
                  key={product.id}
                  className={cn(
                    'flex items-center justify-between p-4',
                    status.urgent && 'bg-destructive/5'
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      'w-10 h-10 rounded-full flex items-center justify-center',
                      status.urgent ? 'bg-destructive/10 text-destructive' : 'bg-muted text-muted-foreground'
                    )}>
                      <Pill className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="font-medium">{product.nom_produit}</p>
                      <p className="text-sm text-muted-foreground">
                        Expire le {formatDate(product.expirationDate.toISOString().split('T')[0])}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <Badge variant={status.color as any}>{status.label}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">
                      {product.quantite} unités
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
