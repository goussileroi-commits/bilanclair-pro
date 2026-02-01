import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  Utensils, 
  ClipboardList, 
  Pill, 
  Calendar, 
  AlertTriangle,
  Shirt,
  Palette,
  Wrench,
  Users,
  Clock,
  AlertCircle
} from 'lucide-react';
import { useBusinessFeatures } from '@/hooks/useBusinessFeatures';
import { useExpirationAlerts } from '@/hooks/useExpirationAlerts';
import { formatMoney, formatDate } from '@/utils/formatters';
import { cn } from '@/lib/utils';

interface BusinessWidgetsProps {
  ventes: any[];
  produits: any[];
}

export const BusinessWidgets: React.FC<BusinessWidgetsProps> = ({
  ventes,
  produits,
}) => {
  const { businessType } = useBusinessFeatures();

  if (!businessType) return null;

  switch (businessType) {
    case 'restaurant_bar':
      return <RestaurantWidgets ventes={ventes} produits={produits} />;
    case 'pharmacie':
      return <PharmacyWidgets produits={produits} />;
    case 'boutique_vetements':
      return <ClothingWidgets ventes={ventes} produits={produits} />;
    case 'services':
      return <ServicesWidgets ventes={ventes} />;
    default:
      return null;
  }
};

// Restaurant / Bar specific widgets
const RestaurantWidgets: React.FC<{ ventes: any[]; produits: any[] }> = ({ ventes, produits }) => {
  // Calculer les commandes d'aujourd'hui
  const today = new Date().toISOString().split('T')[0];
  const todayOrders = ventes.filter(v => v.date === today);
  
  // Regrouper par heure pour voir les pics
  const ordersByHour = todayOrders.reduce((acc, v) => {
    const hour = v.heure.split(':')[0];
    acc[hour] = (acc[hour] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const peakHour = Object.entries(ordersByHour)
    .sort(([, a], [, b]) => (b as number) - (a as number))[0];

  // Top plats du jour
  const dishCounts = todayOrders.reduce((acc, v) => {
    acc[v.nom_produit] = (acc[v.nom_produit] || 0) + v.quantite_vendue;
    return acc;
  }, {} as Record<string, number>);

  const topDishes = Object.entries(dishCounts)
    .sort(([, a], [, b]) => (b as number) - (a as number))
    .slice(0, 3);

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Utensils className="w-5 h-5 text-primary" />
          Résumé Restaurant
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted rounded-lg text-center">
            <ClipboardList className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{todayOrders.length}</p>
            <p className="text-xs text-muted-foreground">Commandes aujourd'hui</p>
          </div>
          <div className="p-3 bg-muted rounded-lg text-center">
            <Clock className="w-6 h-6 mx-auto text-amber-500 mb-1" />
            <p className="text-2xl font-bold">{peakHour ? `${peakHour[0]}h` : '-'}</p>
            <p className="text-xs text-muted-foreground">Heure de pointe</p>
          </div>
        </div>
        
        {topDishes.length > 0 && (
          <div>
            <p className="text-sm font-medium mb-2">🔥 Plats populaires aujourd'hui</p>
            <div className="space-y-1">
              {topDishes.map(([dish, count], i) => (
                <div key={dish} className="flex items-center justify-between text-sm p-2 bg-muted/50 rounded">
                  <span className="flex items-center gap-2">
                    <span className="text-lg">{['🥇', '🥈', '🥉'][i]}</span>
                    <span className="truncate max-w-[150px]">{dish}</span>
                  </span>
                  <Badge variant="secondary">{count as number}x</Badge>
                </div>
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

// Pharmacy specific widgets
const PharmacyWidgets: React.FC<{ produits: any[] }> = ({ produits }) => {
  const { 
    urgentProducts, 
    expiredProducts, 
    criticalProducts, 
    stats, 
    hasAlerts 
  } = useExpirationAlerts();
  
  // Produits avec date d'expiration
  const productsWithExpiration = produits.filter(p => p.expiration_date);
  const productsWithoutExpiration = produits.filter(p => !p.expiration_date);

  return (
    <div className="space-y-4">
      {/* Alert banner for critical products */}
      {stats.expired > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Médicaments expirés !</AlertTitle>
          <AlertDescription>
            {stats.expired} médicament(s) ont expiré. Retirez-les immédiatement de la vente.
          </AlertDescription>
        </Alert>
      )}
      
      {stats.critical > 0 && (
        <Alert className="bg-amber-500/10 border-amber-500/30 text-amber-700 dark:text-amber-400">
          <AlertTriangle className="h-4 w-4" />
          <AlertTitle>Attention</AlertTitle>
          <AlertDescription>
            {stats.critical} médicament(s) expire(nt) dans les 7 prochains jours.
          </AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-lg flex items-center gap-2">
            <Pill className="w-5 h-5 text-primary" />
            Gestion Pharmacie
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-muted rounded-lg text-center">
              <Pill className="w-5 h-5 mx-auto text-primary mb-1" />
              <p className="text-xl font-bold">{produits.length}</p>
              <p className="text-xs text-muted-foreground">Total</p>
            </div>
            
            <div className={cn(
              "p-3 rounded-lg text-center border",
              stats.expired > 0 
                ? "bg-destructive/10 border-destructive/30" 
                : "bg-muted"
            )}>
              <AlertCircle className={cn(
                "w-5 h-5 mx-auto mb-1",
                stats.expired > 0 ? "text-destructive" : "text-muted-foreground"
              )} />
              <p className={cn(
                "text-xl font-bold",
                stats.expired > 0 && "text-destructive"
              )}>{stats.expired}</p>
              <p className="text-xs text-muted-foreground">Expirés</p>
            </div>
            
            <div className={cn(
              "p-3 rounded-lg text-center border",
              stats.critical > 0 
                ? "bg-amber-500/10 border-amber-500/30" 
                : "bg-muted"
            )}>
              <AlertTriangle className={cn(
                "w-5 h-5 mx-auto mb-1",
                stats.critical > 0 ? "text-amber-500" : "text-muted-foreground"
              )} />
              <p className={cn(
                "text-xl font-bold",
                stats.critical > 0 && "text-amber-600"
              )}>{stats.critical}</p>
              <p className="text-xs text-muted-foreground">&lt;7 jours</p>
            </div>
            
            <div className={cn(
              "p-3 rounded-lg text-center border",
              stats.warning > 0 
                ? "bg-yellow-500/10 border-yellow-500/30" 
                : "bg-muted"
            )}>
              <Calendar className={cn(
                "w-5 h-5 mx-auto mb-1",
                stats.warning > 0 ? "text-yellow-600" : "text-muted-foreground"
              )} />
              <p className={cn(
                "text-xl font-bold",
                stats.warning > 0 && "text-yellow-600"
              )}>{stats.warning}</p>
              <p className="text-xs text-muted-foreground">&lt;30 jours</p>
            </div>
          </div>
          
          {/* Urgent products list */}
          {urgentProducts.length > 0 && (
            <div>
              <p className="text-sm font-medium mb-2 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                Médicaments à surveiller
              </p>
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {urgentProducts.slice(0, 10).map((product) => (
                  <div 
                    key={product.id} 
                    className={cn(
                      "flex items-center justify-between p-2 rounded-lg border",
                      product.status === 'expired' && "bg-destructive/10 border-destructive/30",
                      product.status === 'critical' && "bg-amber-500/10 border-amber-500/30",
                      product.status === 'warning' && "bg-yellow-500/10 border-yellow-500/30"
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <Pill className={cn(
                        "w-4 h-4",
                        product.status === 'expired' && "text-destructive",
                        product.status === 'critical' && "text-amber-500",
                        product.status === 'warning' && "text-yellow-600"
                      )} />
                      <div>
                        <p className="text-sm font-medium">{product.nom_produit}</p>
                        <p className="text-xs text-muted-foreground">
                          {product.quantite} unités
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge 
                        variant={
                          product.status === 'expired' ? 'destructive' : 
                          product.status === 'critical' ? 'default' : 'secondary'
                        }
                        className={cn(
                          product.status === 'critical' && "bg-amber-500",
                          product.status === 'warning' && "bg-yellow-500"
                        )}
                      >
                        {product.status === 'expired' && 'Expiré'}
                        {product.status === 'critical' && `${product.daysUntilExpiration}j`}
                        {product.status === 'warning' && `${product.daysUntilExpiration}j`}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(product.expirationDate.toISOString().split('T')[0])}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {/* Products without expiration dates */}
          {productsWithoutExpiration.length > 0 && (
            <Alert>
              <Calendar className="h-4 w-4" />
              <AlertDescription>
                <strong>{productsWithoutExpiration.length}</strong> produit(s) sans date d'expiration. 
                Ajoutez les dates pour un meilleur suivi.
              </AlertDescription>
            </Alert>
          )}

          {!hasAlerts && productsWithExpiration.length > 0 && (
            <div className="text-center py-4 text-muted-foreground">
              <p className="text-sm">✅ Aucune alerte d'expiration</p>
              <p className="text-xs">Tous vos médicaments sont dans les délais.</p>
            </div>
          )}

          {/* Tips */}
          <div className="text-sm text-muted-foreground border-t pt-4">
            <p className="font-medium mb-1">💡 Bonnes pratiques :</p>
            <ul className="list-disc list-inside space-y-1 text-xs">
              <li>Vérifier les stocks critiques quotidiennement</li>
              <li>Ranger par date d'expiration (FIFO)</li>
              <li>Retirer immédiatement les médicaments expirés</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

// Clothing store specific widgets
const ClothingWidgets: React.FC<{ ventes: any[]; produits: any[] }> = ({ ventes, produits }) => {
  const today = new Date().toISOString().split('T')[0];
  const todaySales = ventes.filter(v => v.date === today);
  
  // Panier moyen
  const avgBasket = todaySales.length > 0
    ? todaySales.reduce((sum, v) => sum + v.chiffre_affaires, 0) / todaySales.length
    : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Shirt className="w-5 h-5 text-primary" />
          Boutique Mode
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted rounded-lg text-center">
            <Shirt className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{produits.length}</p>
            <p className="text-xs text-muted-foreground">Articles</p>
          </div>
          <div className="p-3 bg-muted rounded-lg text-center">
            <Palette className="w-6 h-6 mx-auto text-pink-500 mb-1" />
            <p className="text-2xl font-bold">{formatMoney(avgBasket)}</p>
            <p className="text-xs text-muted-foreground">Panier moyen</p>
          </div>
        </div>

        <div className="text-sm text-muted-foreground">
          <p className="font-medium mb-1">💡 Astuce vente :</p>
          <p className="text-xs">
            Proposez des accessoires complémentaires pour augmenter le panier moyen !
          </p>
        </div>
      </CardContent>
    </Card>
  );
};

// Services specific widgets
const ServicesWidgets: React.FC<{ ventes: any[] }> = ({ ventes }) => {
  const today = new Date().toISOString().split('T')[0];
  const todayServices = ventes.filter(v => v.date === today);
  const totalToday = todayServices.reduce((sum, v) => sum + v.chiffre_affaires, 0);

  // Nombre de clients uniques (approximation par nombre de ventes)
  const clientCount = todayServices.length;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-lg flex items-center gap-2">
          <Wrench className="w-5 h-5 text-primary" />
          Prestations du jour
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 bg-muted rounded-lg text-center">
            <Users className="w-6 h-6 mx-auto text-primary mb-1" />
            <p className="text-2xl font-bold">{clientCount}</p>
            <p className="text-xs text-muted-foreground">Clients servis</p>
          </div>
          <div className="p-3 bg-emerald-500/10 rounded-lg text-center border border-emerald-500/20">
            <span className="text-2xl">💰</span>
            <p className="text-2xl font-bold text-emerald-600">{formatMoney(totalToday)}</p>
            <p className="text-xs text-muted-foreground">CA aujourd'hui</p>
          </div>
        </div>

        <Alert>
          <Calendar className="h-4 w-4" />
          <AlertDescription>
            <strong>Rappel :</strong> Pensez à confirmer vos prochains rendez-vous !
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  );
};
