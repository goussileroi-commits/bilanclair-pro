import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { 
  Users, Search, Mail, Building, CreditCard, 
  MessageCircle, Loader2, RefreshCw, Filter, ChevronDown
} from 'lucide-react';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { format, parseISO } from 'date-fns';
import { fr } from 'date-fns/locale';
import { PLAN_LABELS, SubscriptionPlan } from '@/types/subscription';
import { getWhatsAppUrl } from '@/lib/constants';

interface ClientData {
  id: string;
  email: string;
  created_at: string;
  organization?: {
    id: string;
    name: string;
    business_type: string;
    owner_name?: string;
  };
  subscription?: {
    plan: SubscriptionPlan;
    is_active: boolean;
    expires_at?: string;
  };
  codes_used: number;
}

export function ClientManagement() {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'expired' | 'free'>('all');

  // Fetch clients data with real-time refresh - using organizations as primary source
  const { data: clients, isLoading, refetch } = useQuery({
    queryKey: ['admin-clients'],
    queryFn: async () => {
      // Get ALL organizations (each org = 1 client/admin)
      const { data: orgs, error: orgsError } = await supabase
        .from('organizations')
        .select('*')
        .order('created_at', { ascending: false });

      if (orgsError) throw orgsError;

      // Get profiles for emails
      const { data: profiles } = await supabase
        .from('profiles')
        .select('*');

      // Get ALL subscriptions (not just active ones)
      const { data: subscriptions } = await supabase
        .from('user_subscriptions')
        .select('*');

      // Get access codes usage
      const { data: codes } = await supabase
        .from('access_codes')
        .select('used_by_user_id')
        .eq('status', 'used');

      // Combine data - use organizations as primary source (every admin has one)
      const clientsData: ClientData[] = (orgs || []).map(org => {
        const profile = profiles?.find(p => p.user_id === org.admin_user_id);
        // Get the most recent subscription for this user
        const userSubs = subscriptions?.filter(s => s.user_id === org.admin_user_id) || [];
        const activeSub = userSubs.find(s => s.is_active) || userSubs[0];
        const codesCount = codes?.filter(c => c.used_by_user_id === org.admin_user_id).length || 0;

        return {
          id: org.admin_user_id,
          email: profile?.email || 'Email non disponible',
          created_at: org.created_at,
          organization: {
            id: org.id,
            name: org.name,
            business_type: org.business_type,
            owner_name: org.owner_name || undefined,
          },
          subscription: activeSub ? {
            plan: activeSub.plan as SubscriptionPlan,
            is_active: activeSub.is_active,
            expires_at: activeSub.expires_at || undefined,
          } : undefined,
          codes_used: codesCount,
        };
      });

      return clientsData;
    },
    // Refresh every 5 seconds to show new clients immediately
    refetchInterval: 5000,
    // Don't use stale data
    staleTime: 0,
  });

  // Filter clients
  const filteredClients = useMemo(() => {
    if (!clients) return [];
    
    return clients.filter(client => {
      // Search filter
      if (searchTerm) {
        const searchLower = searchTerm.toLowerCase();
        const matchesEmail = client.email.toLowerCase().includes(searchLower);
        const matchesOrg = client.organization?.name.toLowerCase().includes(searchLower);
        const matchesOwner = client.organization?.owner_name?.toLowerCase().includes(searchLower);
        if (!matchesEmail && !matchesOrg && !matchesOwner) return false;
      }

      // Status filter
      if (statusFilter === 'active' && !client.subscription?.is_active) return false;
      if (statusFilter === 'expired' && (client.subscription?.is_active || !client.subscription)) return false;
      if (statusFilter === 'free' && client.subscription) return false;

      return true;
    });
  }, [clients, searchTerm, statusFilter]);

  const sendEmail = (email: string) => {
    const subject = encodeURIComponent('Message de KingDigit - BilanClair Pro');
    const body = encodeURIComponent('Bonjour,\n\nMessage envoyé par le propriétaire de KingDigit.\n\nCordialement,\nKingDigit');
    window.open(`mailto:${email}?subject=${subject}&body=${body}`);
  };

  const sendWhatsApp = (email: string, name?: string) => {
    const message = `Bonjour${name ? ` ${name}` : ''},\n\nMessage de KingDigit concernant votre compte BilanClair Pro.\n\nCordialement,\nL'équipe KingDigit`;
    window.open(getWhatsAppUrl(message), '_blank');
  };

  const getStatusBadge = (client: ClientData) => {
    if (!client.subscription) {
      return <Badge variant="secondary">Gratuit</Badge>;
    }
    if (client.subscription.is_active) {
      return <Badge className="bg-success text-success-foreground">{PLAN_LABELS[client.subscription.plan]}</Badge>;
    }
    return <Badge variant="destructive">Expiré</Badge>;
  };

  const stats = useMemo(() => {
    if (!clients) return { total: 0, active: 0, free: 0 };
    return {
      total: clients.length,
      active: clients.filter(c => c.subscription?.is_active).length,
      free: clients.filter(c => !c.subscription).length,
    };
  }, [clients]);

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-primary" />
              <div>
                <p className="text-sm text-muted-foreground">Total clients</p>
                <p className="text-2xl font-bold">{stats.total}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <CreditCard className="w-5 h-5 text-success" />
              <div>
                <p className="text-sm text-muted-foreground">Abonnés actifs</p>
                <p className="text-2xl font-bold">{stats.active}</p>
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-4">
            <div className="flex items-center gap-3">
              <Users className="w-5 h-5 text-muted-foreground" />
              <div>
                <p className="text-sm text-muted-foreground">Plan gratuit</p>
                <p className="text-2xl font-bold">{stats.free}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Card */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Gestion des clients
              </CardTitle>
              <CardDescription>
                Liste de tous les utilisateurs de l'application
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Actualiser
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Filters */}
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Rechercher par email, entreprise..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="outline" className="gap-2">
                  <Filter className="w-4 h-4" />
                  {statusFilter === 'all' ? 'Tous' : 
                   statusFilter === 'active' ? 'Actifs' :
                   statusFilter === 'expired' ? 'Expirés' : 'Gratuit'}
                  <ChevronDown className="w-4 h-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent>
                <DropdownMenuItem onClick={() => setStatusFilter('all')}>Tous</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('active')}>Actifs</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('expired')}>Expirés</DropdownMenuItem>
                <DropdownMenuItem onClick={() => setStatusFilter('free')}>Gratuit</DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Table */}
          {isLoading ? (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : filteredClients.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Entreprise</TableHead>
                    <TableHead>Plan</TableHead>
                    <TableHead>Codes utilisés</TableHead>
                    <TableHead>Inscrit le</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredClients.map((client) => (
                    <TableRow key={client.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{client.organization?.owner_name || 'N/A'}</p>
                          <p className="text-xs text-muted-foreground">{client.email}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        {client.organization ? (
                          <div className="flex items-center gap-2">
                            <Building className="w-4 h-4 text-muted-foreground" />
                            <span>{client.organization.name}</span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>{getStatusBadge(client)}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{client.codes_used}</Badge>
                      </TableCell>
                      <TableCell className="text-xs">
                        {format(parseISO(client.created_at), 'dd MMM yyyy', { locale: fr })}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => sendEmail(client.email)}
                            title="Envoyer un email"
                          >
                            <Mail className="w-4 h-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-success hover:text-success hover:bg-success/10"
                            onClick={() => sendWhatsApp(client.email, client.organization?.owner_name)}
                            title="Contacter via WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-8 text-muted-foreground">
              <Users className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p>Aucun client trouvé</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
