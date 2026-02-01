import { AccessCodeGenerator } from '@/components/subscription/AccessCodeGenerator';
import { ClientManagement } from '@/components/admin/ClientManagement';
import { PaymentRequestsManager } from '@/components/admin/PaymentRequestsManager';
import { useAuth } from '@/contexts/AuthContext';
import { Navigate } from 'react-router-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Shield, Key, Users, CreditCard, Crown } from 'lucide-react';
import { SUPER_ADMIN_EMAIL } from '@/lib/constants';

export default function SuperAdmin() {
  const { user, loading } = useAuth();
  
  const isSuperAdmin = user?.email === SUPER_ADMIN_EMAIL;

  // Loading state
  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
      </div>
    );
  }

  // Not logged in - redirect to auth
  if (!user) {
    return <Navigate to="/auth" replace />;
  }

  // Not super admin - access denied
  if (!isSuperAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Card className="w-full max-w-md">
          <CardHeader className="text-center">
            <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-destructive">Accès Refusé</CardTitle>
            <CardDescription>
              Cette page est réservée au Super-Administrateur de KING_DIGIT.
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  // Super admin - show the panel
  return (
    <div className="animate-fade-in p-4 md:p-6 max-w-6xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-full bg-gradient-to-r from-purple-500 to-pink-500 flex items-center justify-center">
          <Crown className="w-6 h-6 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Panel Super Admin</h1>
          <p className="text-muted-foreground text-sm">
            KING_DIGIT - Gestion complète de l'application
          </p>
        </div>
      </div>

      <Tabs defaultValue="codes" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="codes" className="gap-2">
            <Key className="w-4 h-4" />
            <span className="hidden sm:inline">Panel Code</span>
            <span className="sm:hidden">Codes</span>
          </TabsTrigger>
          <TabsTrigger value="clients" className="gap-2">
            <Users className="w-4 h-4" />
            <span className="hidden sm:inline">Clients</span>
            <span className="sm:hidden">Clients</span>
          </TabsTrigger>
          <TabsTrigger value="payments" className="gap-2">
            <CreditCard className="w-4 h-4" />
            <span className="hidden sm:inline">Paiements</span>
            <span className="sm:hidden">Paiement</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="codes">
          <AccessCodeGenerator />
        </TabsContent>

        <TabsContent value="clients">
          <ClientManagement />
        </TabsContent>

        <TabsContent value="payments">
          <PaymentRequestsManager />
        </TabsContent>
      </Tabs>
    </div>
  );
}
