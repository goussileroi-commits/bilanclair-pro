import React, { useMemo } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  Package, 
  ShoppingCart, 
  AlertCircle,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  BarChart3,
  PieChart,
  Activity,
  Building2,
  User,
  Trophy
} from 'lucide-react';
import { useProducts, useSales, useExpenses } from '@/hooks/useOrganizationData';
import { useStock } from '@/hooks/useStock';
import { useOrganization } from '@/hooks/useOrganization';
import { useBusinessFeatures } from '@/hooks/useBusinessFeatures';
import { BusinessWidgets } from '@/components/business/BusinessWidgets';
import { formatMoney } from '@/utils/formatters';
import { format, isToday, isThisWeek, isThisMonth, parseISO, startOfDay, subDays } from 'date-fns';
import { fr } from 'date-fns/locale';
import { BUSINESS_TYPES } from '@/types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart as RechartsPieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Area,
  AreaChart
} from 'recharts';
import { cn } from '@/lib/utils';

const COLORS = ['#6366f1', '#ec4899', '#f59e0b', '#10b981', '#3b82f6', '#8b5cf6'];

export default function Dashboard() {
  const { data: produits = [] } = useProducts();
  const { data: ventes = [] } = useSales();
  const { data: frais = [] } = useExpenses();
  const { stockMap, getStockRestant } = useStock(produits, ventes);
  const { organization } = useOrganization();
  const features = useBusinessFeatures();

  // Stats du jour
  const todayStats = useMemo(() => {
    const todayVentes = ventes.filter(v => isToday(parseISO(v.date)));
    const ca = todayVentes.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const benefice = todayVentes.reduce((sum, v) => sum + v.benefice_ligne, 0);
    return { ca, benefice, count: todayVentes.length };
  }, [ventes]);

  // Stats de la semaine
  const weekStats = useMemo(() => {
    const weekVentes = ventes.filter(v => isThisWeek(parseISO(v.date), { weekStartsOn: 1 }));
    const ca = weekVentes.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const benefice = weekVentes.reduce((sum, v) => sum + v.benefice_ligne, 0);
    return { ca, benefice, count: weekVentes.length };
  }, [ventes]);

  // Stats du mois
  const monthStats = useMemo(() => {
    const monthVentes = ventes.filter(v => isThisMonth(parseISO(v.date)));
    const ca = monthVentes.reduce((sum, v) => sum + v.chiffre_affaires, 0);
    const benefice = monthVentes.reduce((sum, v) => sum + v.benefice_ligne, 0);
    return { ca, benefice, count: monthVentes.length };
  }, [ventes]);

  // Produits à stock bas (seulement si stock activé)
  const lowStockProducts = useMemo(() => {
    if (!features.showStock) return [];
    return produits.filter(p => {
      const stock = getStockRestant(p.id);
      return stock <= 3 && stock > 0;
    });
  }, [produits, getStockRestant, features.showStock]);

  // Produits épuisés (seulement si stock activé)
  const outOfStockProducts = useMemo(() => {
    if (!features.showStock) return [];
    return produits.filter(p => getStockRestant(p.id) <= 0);
  }, [produits, getStockRestant, features.showStock]);

  // Top 5 produits vendus
  const topProducts = useMemo(() => {
    const productSales: Record<string, { nom: string; quantite: number; ca: number }> = {};
    
    ventes.filter(v => isThisMonth(parseISO(v.date))).forEach(v => {
      if (!productSales[v.nom_produit]) {
        productSales[v.nom_produit] = { nom: v.nom_produit, quantite: 0, ca: 0 };
      }
      productSales[v.nom_produit].quantite += v.quantite_vendue;
      productSales[v.nom_produit].ca += v.chiffre_affaires;
    });
    
    return Object.values(productSales)
      .sort((a, b) => b.ca - a.ca)
      .slice(0, 5);
  }, [ventes]);

  // Données pour le graphique de CA journalier (7 derniers jours)
  const dailyChartData = useMemo(() => {
    const data = [];
    for (let i = 6; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dayVentes = ventes.filter(v => 
        format(parseISO(v.date), 'yyyy-MM-dd') === format(date, 'yyyy-MM-dd')
      );
      const ca = dayVentes.reduce((sum, v) => sum + v.chiffre_affaires, 0);
      const benefice = dayVentes.reduce((sum, v) => sum + v.benefice_ligne, 0);
      data.push({
        jour: format(date, 'EEE', { locale: fr }),
        date: format(date, 'dd/MM'),
        CA: ca,
        Bénéfice: benefice,
      });
    }
    return data;
  }, [ventes]);

  // Répartition CA par produit (pie chart)
  const pieChartData = useMemo(() => {
    return topProducts.map((p, i) => ({
      name: p.nom,
      value: p.ca,
      color: COLORS[i % COLORS.length],
    }));
  }, [topProducts]);

  // 5 dernières ventes
  const recentSales = useMemo(() => {
    return [...ventes]
      .sort((a, b) => {
        const dateA = parseISO(`${a.date}T${a.heure}`);
        const dateB = parseISO(`${b.date}T${b.heure}`);
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 5);
  }, [ventes]);

  // Meilleur employé du mois
  const topEmployee = useMemo(() => {
    const employeeSales: Record<string, { name: string; ca: number; count: number }> = {};
    
    ventes.filter(v => isThisMonth(parseISO(v.date)) && v.employee_name).forEach(v => {
      const name = v.employee_name!;
      if (!employeeSales[name]) {
        employeeSales[name] = { name, ca: 0, count: 0 };
      }
      employeeSales[name].ca += v.chiffre_affaires;
      employeeSales[name].count += 1;
    });
    
    const sorted = Object.values(employeeSales).sort((a, b) => b.ca - a.ca);
    return sorted[0] || null;
  }, [ventes]);

  // Get business type label
  const businessTypeLabel = useMemo(() => {
    if (!organization?.business_type) return null;
    return BUSINESS_TYPES.find(t => t.value === organization.business_type)?.label || null;
  }, [organization?.business_type]);

  return (
    <div className="animate-fade-in space-y-6">
      {/* Header with business info - Always show */}
      <Card className="bg-gradient-to-r from-primary/10 via-primary/5 to-transparent border-primary/20">
        <CardContent className="py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-xl bg-primary/20 flex items-center justify-center">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-foreground">
                  {organization?.name || 'Mon Entreprise'}
                </h1>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  {organization?.owner_name && (
                    <>
                      <User className="w-4 h-4" />
                      <span>{organization.owner_name}</span>
                      <span>•</span>
                    </>
                  )}
                  {businessTypeLabel && (
                    <Badge variant="secondary" className="text-xs">
                      {businessTypeLabel}
                    </Badge>
                  )}
                  {!businessTypeLabel && !organization?.owner_name && (
                    <span className="text-xs">Configurez votre entreprise dans Paramètres</span>
                  )}
                </div>
              </div>
            </div>
            {topEmployee && (
              <div className="flex items-center gap-3 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                <Trophy className="w-5 h-5 text-amber-500" />
                <div>
                  <p className="text-xs text-muted-foreground">Meilleur employé ce mois</p>
                  <p className="font-semibold">{topEmployee.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatMoney(topEmployee.ca)} • {topEmployee.count} ventes
                  </p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <PageHeader
        title="Dashboard"
        description="Vue d'ensemble de votre activité en temps réel"
      />

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5 border-primary/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">CA Aujourd'hui</p>
                <p className="text-2xl font-bold text-primary">{formatMoney(todayStats.ca)}</p>
                <p className="text-xs text-muted-foreground">{todayStats.count} ventes</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
                <DollarSign className="w-6 h-6 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-500/10 to-emerald-500/5 border-emerald-500/20">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Bénéfice Aujourd'hui</p>
                <p className="text-2xl font-bold text-emerald-600">{formatMoney(todayStats.benefice)}</p>
                <div className="flex items-center text-xs">
                  {todayStats.benefice >= 0 ? (
                    <ArrowUpRight className="w-3 h-3 text-emerald-500 mr-1" />
                  ) : (
                    <ArrowDownRight className="w-3 h-3 text-red-500 mr-1" />
                  )}
                  <span className={todayStats.benefice >= 0 ? 'text-emerald-600' : 'text-red-600'}>
                    {todayStats.ca > 0 ? ((todayStats.benefice / todayStats.ca) * 100).toFixed(0) : 0}% marge
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-emerald-500/20 flex items-center justify-center">
                <TrendingUp className="w-6 h-6 text-emerald-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">CA ce mois</p>
                <p className="text-2xl font-bold">{formatMoney(monthStats.ca)}</p>
                <p className="text-xs text-muted-foreground">{monthStats.count} ventes</p>
              </div>
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <BarChart3 className="w-6 h-6 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{features.productLabelPlural} actifs</p>
                <p className="text-2xl font-bold">{produits.length}</p>
                {features.showStock && (
                <div className="flex items-center gap-2 text-xs">
                  {outOfStockProducts.length > 0 && (
                    <span className="text-destructive flex items-center">
                      <AlertCircle className="w-3 h-3 mr-1" />
                      {outOfStockProducts.length} épuisés
                    </span>
                  )}
                </div>
                )}
              </div>
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Package className="w-6 h-6 text-muted-foreground" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Graphiques */}
      <div className="grid lg:grid-cols-3 gap-6">
        {/* Graphique CA 7 jours */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Activity className="w-5 h-5 text-primary" />
              Évolution sur 7 jours
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={dailyChartData}>
                  <defs>
                    <linearGradient id="colorCA" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6366f1" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorBenefice" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis dataKey="jour" className="text-xs" />
                  <YAxis className="text-xs" tickFormatter={(v) => `${v / 1000}k`} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => formatMoney(value)}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="CA" 
                    stroke="#6366f1" 
                    fillOpacity={1} 
                    fill="url(#colorCA)" 
                    strokeWidth={2}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="Bénéfice" 
                    stroke="#10b981" 
                    fillOpacity={1} 
                    fill="url(#colorBenefice)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Pie chart top produits */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <PieChart className="w-5 h-5 text-primary" />
              Top produits (ce mois)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[180px]">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={pieChartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={40}
                    outerRadius={70}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {pieChartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'hsl(var(--card))', 
                      border: '1px solid hsl(var(--border))',
                      borderRadius: '8px',
                    }}
                    formatter={(value: number) => formatMoney(value)}
                  />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-2 mt-2">
              {topProducts.slice(0, 3).map((p, i) => (
                <div key={p.nom} className="flex items-center justify-between text-sm">
                  <div className="flex items-center gap-2">
                    <div 
                      className="w-3 h-3 rounded-full" 
                      style={{ backgroundColor: COLORS[i] }} 
                    />
                    <span className="truncate max-w-[120px]">{p.nom}</span>
                  </div>
                  <span className="font-medium">{formatMoney(p.ca)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alertes et dernières ventes */}
      <div className="grid lg:grid-cols-2 gap-6">
        {/* Alertes stock */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              Alertes stock
            </CardTitle>
          </CardHeader>
          <CardContent>
            {lowStockProducts.length === 0 && outOfStockProducts.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4 text-center">
                Aucune alerte de stock
              </p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {outOfStockProducts.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-destructive/10 border border-destructive/20">
                    <span className="text-sm font-medium">{p.nom_produit}</span>
                    <Badge variant="destructive" className="text-xs">Épuisé</Badge>
                  </div>
                ))}
                {lowStockProducts.map(p => (
                  <div key={p.id} className="flex items-center justify-between p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <span className="text-sm font-medium">{p.nom_produit}</span>
                    <Badge variant="secondary" className="text-xs bg-amber-500/20 text-amber-700">
                      Stock: {getStockRestant(p.id)}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Dernières ventes */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Dernières ventes
            </CardTitle>
          </CardHeader>
          <CardContent>
            {recentSales.length === 0 ? (
              <p className="text-muted-foreground text-sm py-4 text-center">
                Aucune vente récente
              </p>
            ) : (
              <div className="space-y-2 max-h-[200px] overflow-y-auto">
                {recentSales.map(v => (
                  <div key={v.id} className="flex items-center justify-between p-2 rounded-lg bg-muted/50">
                    <div>
                      <p className="text-sm font-medium">{v.nom_produit}</p>
                      <p className="text-xs text-muted-foreground">
                        {v.quantite_vendue} × {formatMoney(v.prix_vente_unitaire)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold">{formatMoney(v.chiffre_affaires)}</p>
                      <p className="text-xs text-muted-foreground">
                        {format(parseISO(v.date), 'dd/MM')} {v.heure.slice(0, 5)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Widget spécifique au métier */}
      <BusinessWidgets ventes={ventes} produits={produits} />
    </div>
  );
}
