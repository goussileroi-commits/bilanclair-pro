import { useState, useMemo } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { 
  Key, Loader2, Copy, Check, RefreshCw, TrendingUp, 
  Users, CreditCard, Calendar, Filter, BarChart3, 
  CheckCircle, XCircle, Clock, Trash2, Power, MessageCircle,
  Wand2, FileText
} from 'lucide-react';
import { useSubscription } from '@/hooks/useSubscription';
import { 
  PLAN_PRICES, PLAN_LABELS, DURATION_OPTIONS, 
  SubscriptionPlan, AccessCodeStatus, calculatePrice 
} from '@/types/subscription';
import { getWhatsAppUrl } from '@/lib/constants';
import { toast } from 'sonner';
import { format, subDays, isAfter, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { cn } from '@/lib/utils';

export function AccessCodeGenerator() {
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan>('pro');
  const [selectedDuration, setSelectedDuration] = useState<number>(30);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<AccessCodeStatus | 'all'>('all');
  const [planFilter, setPlanFilter] = useState<SubscriptionPlan | 'all'>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [isAutoMode, setIsAutoMode] = useState(false);
  const [codeNotes, setCodeNotes] = useState('');
  
  const { generateCode, accessCodes, isLoadingCodes } = useSubscription();

  const totalPrice = calculatePrice(selectedPlan, selectedDuration);

  // Calculate statistics
  const stats = useMemo(() => {
    if (!accessCodes || accessCodes.length === 0) {
      return {
        total: 0,
        unused: 0,
        used: 0,
        expired: 0,
        totalRevenue: 0,
        revenueThisMonth: 0,
        usageRate: 0,
        last30Days: 0,
        proCount: 0,
        premiumCount: 0,
      };
    }

    const now = new Date();
    const thirtyDaysAgo = subDays(now, 30);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const unused = accessCodes.filter(c => c.status === 'unused').length;
    const used = accessCodes.filter(c => c.status === 'used').length;
    const expired = accessCodes.filter(c => c.status === 'expired').length;
    
    const totalRevenue = accessCodes
      .filter(c => c.status === 'used')
      .reduce((sum, c) => sum + c.price_fcfa, 0);
    
    const revenueThisMonth = accessCodes
      .filter(c => c.status === 'used' && c.used_at && isAfter(parseISO(c.used_at), startOfMonth))
      .reduce((sum, c) => sum + c.price_fcfa, 0);

    const last30Days = accessCodes
      .filter(c => isAfter(parseISO(c.created_at), thirtyDaysAgo))
      .length;

    const proCount = accessCodes.filter(c => c.plan === 'pro' && c.status === 'used').length;
    const premiumCount = accessCodes.filter(c => c.plan === 'premium' && c.status === 'used').length;

    return {
      total: accessCodes.length,
      unused,
      used,
      expired,
      totalRevenue,
      revenueThisMonth,
      usageRate: accessCodes.length > 0 ? Math.round((used / accessCodes.length) * 100) : 0,
      last30Days,
      proCount,
      premiumCount,
    };
  }, [accessCodes]);

  // Filter codes
  const filteredCodes = useMemo(() => {
    if (!accessCodes) return [];
    
    return accessCodes.filter(code => {
      if (statusFilter !== 'all' && code.status !== statusFilter) return false;
      if (planFilter !== 'all' && code.plan !== planFilter) return false;
      if (searchTerm && !code.code.toLowerCase().includes(searchTerm.toLowerCase())) return false;
      return true;
    });
  }, [accessCodes, statusFilter, planFilter, searchTerm]);

  const handleGenerate = async () => {
    const durationMonths = selectedDuration === 7 ? 1 : (selectedDuration === 90 ? 3 : 1);
    await generateCode.mutateAsync({
      plan: selectedPlan,
      duration: durationMonths,
    });
  };

  const copyToClipboard = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopiedCode(code);
    toast.success('Code copié !');
    setTimeout(() => setCopiedCode(null), 2000);
  };

  const sendViaWhatsApp = (code: string, plan: string, duration: number) => {
    const message = `🎉 Votre code d'accès BilanClair Pro\n\n` +
      `📱 Code: ${code}\n` +
      `📦 Plan: ${PLAN_LABELS[plan as SubscriptionPlan]}\n` +
      `⏱️ Durée: ${duration} jours\n\n` +
      `Entrez ce code dans l'application pour activer votre abonnement.\n\n` +
      `Merci de votre confiance ! - KingDigit`;
    
    window.open(getWhatsAppUrl(message), '_blank');
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'unused':
        return <Badge variant="secondary" className="gap-1"><Clock className="w-3 h-3" /> Non utilisé</Badge>;
      case 'used':
        return <Badge variant="default" className="gap-1 bg-green-600"><CheckCircle className="w-3 h-3" /> Utilisé</Badge>;
      case 'expired':
        return <Badge variant="destructive" className="gap-1"><XCircle className="w-3 h-3" /> Expiré</Badge>;
      default:
        return <Badge>{status}</Badge>;
    }
  };

  const getPlanBadge = (plan: SubscriptionPlan) => {
    const colors: Record<SubscriptionPlan, string> = {
      free: 'bg-gray-100 text-gray-800 dark:bg-gray-800 dark:text-gray-200',
      pro: 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200',
      premium: 'bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200',
    };
    return (
      <Badge variant="outline" className={colors[plan]}>
        {PLAN_LABELS[plan]}
      </Badge>
    );
  };

  return (
    <div className="space-y-6">
      {/* Statistics Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-primary/10 to-primary/5">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Codes générés</p>
                <p className="text-2xl font-bold">{stats.total}</p>
                <p className="text-xs text-muted-foreground">+{stats.last30Days} ce mois</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                <Key className="w-5 h-5 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-500/10 to-green-500/5">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Codes utilisés</p>
                <p className="text-2xl font-bold">{stats.used}</p>
                <p className="text-xs text-muted-foreground">{stats.usageRate}% taux</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                <Users className="w-5 h-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-yellow-500/10 to-yellow-500/5">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Revenu total</p>
                <p className="text-2xl font-bold">{stats.totalRevenue.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">FCFA</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-yellow-500/20 flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-yellow-600" />
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-blue-500/10 to-blue-500/5">
          <CardContent className="pt-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">Ce mois</p>
                <p className="text-2xl font-bold">{stats.revenueThisMonth.toLocaleString()}</p>
                <p className="text-xs text-muted-foreground">FCFA</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-500/20 flex items-center justify-center">
                <TrendingUp className="w-5 h-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Plan Distribution */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-gray-400"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Non utilisés</p>
                <p className="text-xs text-muted-foreground">{stats.unused} codes en attente</p>
              </div>
              <span className="text-xl font-bold">{stats.unused}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-blue-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Plan Pro</p>
                <p className="text-xs text-muted-foreground">Abonnements actifs</p>
              </div>
              <span className="text-xl font-bold">{stats.proCount}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-purple-500"></div>
              <div className="flex-1">
                <p className="text-sm font-medium">Plan Premium</p>
                <p className="text-xs text-muted-foreground">Abonnements actifs</p>
              </div>
              <span className="text-xl font-bold">{stats.premiumCount}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="generate" className="space-y-4">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="generate" className="gap-2">
            <Wand2 className="w-4 h-4" />
            Générer
          </TabsTrigger>
          <TabsTrigger value="history" className="gap-2">
            <BarChart3 className="w-4 h-4" />
            Historique
          </TabsTrigger>
        </TabsList>

        <TabsContent value="generate">
          {/* Generator Card */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="w-5 h-5" />
                Générer un code d'accès
              </CardTitle>
              <CardDescription>
                Créez des codes uniques pour vos clients après confirmation de paiement
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Mode Toggle */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-lg">
                <div className="flex items-center gap-2">
                  <Wand2 className="w-4 h-4" />
                  <span className="text-sm font-medium">Mode automatique</span>
                </div>
                <Switch
                  checked={isAutoMode}
                  onCheckedChange={setIsAutoMode}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Plan</Label>
                  <Select
                    value={selectedPlan}
                    onValueChange={(v) => setSelectedPlan(v as SubscriptionPlan)}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pro">
                        Pro - {PLAN_PRICES.pro.toLocaleString()} FCFA/mois
                      </SelectItem>
                      <SelectItem value="premium">
                        Premium - {PLAN_PRICES.premium.toLocaleString()} FCFA/mois
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Durée</Label>
                  <Select
                    value={selectedDuration.toString()}
                    onValueChange={(v) => setSelectedDuration(parseInt(v))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {DURATION_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value.toString()}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label>Notes (optionnel)</Label>
                <Textarea
                  placeholder="Ex: Paiement reçu via MTN MoMo..."
                  value={codeNotes}
                  onChange={(e) => setCodeNotes(e.target.value)}
                  className="h-20"
                />
              </div>

              <div className="bg-muted p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Prix total</span>
                  <span className="text-2xl font-bold">{totalPrice.toLocaleString()} FCFA</span>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  {PLAN_LABELS[selectedPlan]} pour {DURATION_OPTIONS.find(d => d.value === selectedDuration)?.label}
                </p>
              </div>

              <Button
                onClick={handleGenerate}
                disabled={generateCode.isPending}
                className="w-full"
                size="lg"
              >
                {generateCode.isPending ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Génération...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Générer le code
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history">
          {/* Codes List with Filters */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calendar className="w-5 h-5" />
                Historique des codes
              </CardTitle>
              <CardDescription>
                Tous les codes générés avec filtres avancés
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Filters */}
              <div className="flex flex-wrap gap-3 p-3 bg-muted/50 rounded-lg">
                <div className="flex items-center gap-2">
                  <Filter className="w-4 h-4 text-muted-foreground" />
                  <span className="text-sm font-medium">Filtres:</span>
                </div>
                <Input
                  placeholder="Rechercher un code..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-40 h-8"
                />
                <Select
                  value={statusFilter}
                  onValueChange={(v) => setStatusFilter(v as AccessCodeStatus | 'all')}
                >
                  <SelectTrigger className="w-36 h-8">
                    <SelectValue placeholder="Statut" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les statuts</SelectItem>
                    <SelectItem value="unused">Non utilisés</SelectItem>
                    <SelectItem value="used">Utilisés</SelectItem>
                    <SelectItem value="expired">Expirés</SelectItem>
                  </SelectContent>
                </Select>
                <Select
                  value={planFilter}
                  onValueChange={(v) => setPlanFilter(v as SubscriptionPlan | 'all')}
                >
                  <SelectTrigger className="w-32 h-8">
                    <SelectValue placeholder="Plan" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tous les plans</SelectItem>
                    <SelectItem value="basic">Basic</SelectItem>
                    <SelectItem value="pro">Pro</SelectItem>
                    <SelectItem value="premium">Premium</SelectItem>
                  </SelectContent>
                </Select>
                {(statusFilter !== 'all' || planFilter !== 'all' || searchTerm) && (
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      setStatusFilter('all');
                      setPlanFilter('all');
                      setSearchTerm('');
                    }}
                  >
                    Réinitialiser
                  </Button>
                )}
              </div>

              {/* Results count */}
              <p className="text-sm text-muted-foreground">
                {filteredCodes.length} code{filteredCodes.length > 1 ? 's' : ''} trouvé{filteredCodes.length > 1 ? 's' : ''}
              </p>

              {isLoadingCodes ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin" />
                </div>
              ) : filteredCodes.length > 0 ? (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Code</TableHead>
                        <TableHead>Plan</TableHead>
                        <TableHead>Durée</TableHead>
                        <TableHead>Prix</TableHead>
                        <TableHead>Statut</TableHead>
                        <TableHead>Créé le</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredCodes.map((code) => (
                        <TableRow key={code.id}>
                          <TableCell>
                            <code className="font-mono text-sm bg-muted px-2 py-1 rounded">
                              {code.code}
                            </code>
                          </TableCell>
                          <TableCell>{getPlanBadge(code.plan as SubscriptionPlan)}</TableCell>
                          <TableCell>{code.duration_months} mois</TableCell>
                          <TableCell>{code.price_fcfa.toLocaleString()} F</TableCell>
                          <TableCell>{getStatusBadge(code.status)}</TableCell>
                          <TableCell className="text-xs">
                            {format(parseISO(code.created_at), 'dd MMM yyyy', { locale: fr })}
                          </TableCell>
                          <TableCell>
                            <div className="flex gap-1">
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8"
                                onClick={() => copyToClipboard(code.code)}
                              >
                                {copiedCode === code.code ? (
                                  <Check className="w-4 h-4 text-green-500" />
                                ) : (
                                  <Copy className="w-4 h-4" />
                                )}
                              </Button>
                              {code.status === 'unused' && (
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  className="h-8 w-8 text-green-600"
                                  onClick={() => sendViaWhatsApp(code.code, code.plan, code.duration_months * 30)}
                                >
                                  <MessageCircle className="w-4 h-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Key className="w-12 h-12 mx-auto mb-3 opacity-30" />
                  <p>Aucun code trouvé</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
