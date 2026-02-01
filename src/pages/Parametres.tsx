import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Settings, Palette, Moon, Sun, LogOut, Trash2, Check, Users, Shield, CreditCard } from 'lucide-react';
import { useTheme } from '@/contexts/ThemeContext';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/hooks/useOrganization';
import { useSuperAdmin } from '@/hooks/useSuperAdmin';
import { EmployeeManagement } from '@/components/admin/EmployeeManagement';
import { EmployeePasswordSettings } from '@/components/admin/EmployeePasswordSettings';
import { EmployeesList } from '@/components/admin/EmployeesList';
import { OrganizationSettings } from '@/components/admin/OrganizationSettings';
import { NotificationSettings } from '@/components/notifications/NotificationSettings';
import { SubscriptionStatus } from '@/components/subscription/SubscriptionStatus';
import { AccessCodeInput } from '@/components/subscription/AccessCodeInput';
import { PaymentRequestForm } from '@/components/subscription/PaymentRequestForm';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { cn } from '@/lib/utils';
import { logError } from '@/lib/logger';

const themeColors = [
  { id: 'cyan', name: 'Cyan', hsl: '187 100% 50%' },
  { id: 'blue', name: 'Bleu', hsl: '217 91% 60%' },
  { id: 'green', name: 'Vert', hsl: '142 76% 45%' },
  { id: 'purple', name: 'Violet', hsl: '262 83% 58%' },
  { id: 'orange', name: 'Orange', hsl: '25 95% 53%' },
  { id: 'red', name: 'Rouge', hsl: '0 84% 60%' },
  { id: 'yellow', name: 'Jaune', hsl: '48 96% 50%' },
  { id: 'pink', name: 'Rose', hsl: '330 81% 60%' },
  { id: 'gray', name: 'Gris', hsl: '220 9% 50%' },
] as const;

export default function Parametres() {
  const navigate = useNavigate();
  const { theme, themeColor, setThemeColor, toggleTheme } = useTheme();
  const { user, signOut } = useAuth();
  const { isAdmin, organization, hasOrganization } = useOrganization();
  const { isSuperAdmin } = useSuperAdmin();
  const [isResetting, setIsResetting] = useState(false);
  const [showPaymentForm, setShowPaymentForm] = useState(false);

  // Un utilisateur est considéré comme admin s'il a le rôle admin OU s'il possède une organisation
  const canManageOrganization = isAdmin || hasOrganization;

  const handleSignOut = async () => {
    await signOut();
    toast.success('Déconnexion réussie');
  };

  const handleResetApp = async () => {
    if (!user) return;
    
    setIsResetting(true);
    try {
      await supabase.from('ventes').delete().eq('user_id', user.id);
      await supabase.from('frais_globaux').delete().eq('user_id', user.id);
      await supabase.from('produits').delete().eq('user_id', user.id);
      
      toast.success('Toutes vos données ont été supprimées');
      window.location.reload();
    } catch (error) {
      toast.error('Erreur lors de la réinitialisation');
      logError('Parametres.handleResetApp', error);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="animate-fade-in">
      <PageHeader
        title="Paramètres"
        description="Personnalisez votre application"
      />

      <div className="space-y-6">
        {/* Abonnement */}
        <SubscriptionStatus />

        {/* Code d'accès */}
        <AccessCodeInput />

        {/* Formulaire de paiement - visible pour tous les utilisateurs connectés */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <CreditCard className="w-4 h-4" />
              Payer mon abonnement
            </CardTitle>
            <CardDescription>
              Effectuez un paiement pour activer ou renouveler votre abonnement.
              <strong className="block mt-1 text-amber-600 dark:text-amber-400">
                ⚠️ Important : Conservez votre reçu de paiement pour l'envoi.
              </strong>
            </CardDescription>
          </CardHeader>
          <CardContent>
            {showPaymentForm ? (
              <PaymentRequestForm onSuccess={() => setShowPaymentForm(false)} />
            ) : (
              <Button 
                className="w-full" 
                onClick={() => setShowPaymentForm(true)}
              >
                <CreditCard className="w-4 h-4 mr-2" />
                Commencer le paiement
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Compte */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Compte
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-medium">Email</p>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
              </div>
            </div>
            
            <Button variant="outline" onClick={handleSignOut} className="w-full">
              <LogOut className="w-4 h-4 mr-2" />
              Se déconnecter
            </Button>

            {/* Lien discret Super-Admin - visible uniquement pour le super_admin */}
            {isSuperAdmin && (
              <Button
                variant="ghost"
                size="sm"
                className="w-full text-xs text-muted-foreground hover:text-primary"
                onClick={() => navigate('/super-admin')}
              >
                <Shield className="w-3 h-3 mr-1" />
                Panel Super-Admin
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Paramètres entreprise - Toujours visible pour les admins */}
        <OrganizationSettings />

        {/* Accès Employés - Toujours visible pour les admins */}
        <EmployeePasswordSettings />

        {/* Liste des Employés - Toujours visible pour les admins */}
        <EmployeesList />

        {/* Gestion des employés via invitation */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Users className="w-4 h-4" />
              Gestion de l'équipe (invitations)
            </CardTitle>
            <CardDescription>
              Invitez et gérez les membres de votre équipe (méthode classique)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <EmployeeManagement />
          </CardContent>
        </Card>

        {/* Notifications */}
        <NotificationSettings />

        {/* Apparence */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Apparence
            </CardTitle>
            <CardDescription>
              Personnalisez le thème de votre application
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Mode sombre */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {theme === 'dark' ? (
                  <Moon className="w-5 h-5 text-muted-foreground" />
                ) : (
                  <Sun className="w-5 h-5 text-muted-foreground" />
                )}
                <div>
                  <Label htmlFor="dark-mode">Mode sombre</Label>
                  <p className="text-sm text-muted-foreground">
                    Activer le thème sombre
                  </p>
                </div>
              </div>
              <Switch
                id="dark-mode"
                checked={theme === 'dark'}
                onCheckedChange={toggleTheme}
              />
            </div>

            {/* Couleur du thème */}
            <div className="space-y-3">
              <Label>Couleur du thème</Label>
              <div className="grid grid-cols-5 gap-3">
                {themeColors.map((color) => (
                  <button
                    key={color.id}
                    onClick={() => setThemeColor(color.id)}
                    className={cn(
                      'aspect-square rounded-xl transition-all duration-200',
                      'flex items-center justify-center',
                      'ring-2 ring-offset-2 ring-offset-background',
                      themeColor === color.id 
                        ? 'ring-foreground scale-110' 
                        : 'ring-transparent hover:ring-muted-foreground/50 hover:scale-105'
                    )}
                    style={{ backgroundColor: `hsl(${color.hsl})` }}
                    title={color.name}
                  >
                    {themeColor === color.id && (
                      <Check className="w-5 h-5 text-white drop-shadow-md" />
                    )}
                  </button>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Couleur actuelle : <span className="text-primary font-medium">{themeColors.find(c => c.id === themeColor)?.name}</span>
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Zone de danger */}
        <Card className="border-destructive/50">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2 text-destructive">
              <Trash2 className="w-4 h-4" />
              Zone de danger
            </CardTitle>
            <CardDescription>
              Actions irréversibles
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" className="w-full">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Réinitialiser l'application
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Êtes-vous absolument sûr ?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Cette action est irréversible. Toutes vos données seront 
                    définitivement supprimées :
                    <ul className="list-disc list-inside mt-2 space-y-1">
                      <li>Tous vos produits</li>
                      <li>Toutes vos ventes</li>
                      <li>Tous vos frais</li>
                      <li>Tous vos bilans</li>
                    </ul>
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Annuler</AlertDialogCancel>
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <Button variant="destructive">
                        Confirmer la suppression
                      </Button>
                    </AlertDialogTrigger>
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Dernière confirmation</AlertDialogTitle>
                        <AlertDialogDescription>
                          Cette action supprimera TOUTES vos données. 
                          Voulez-vous vraiment continuer ?
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Non, annuler</AlertDialogCancel>
                        <AlertDialogAction
                          onClick={handleResetApp}
                          className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                          disabled={isResetting}
                        >
                          {isResetting ? 'Suppression...' : 'Oui, tout supprimer'}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center py-6">
          <p className="text-sm text-muted-foreground">
            BilanClair Pro v1.0.0
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            Gestion commerciale simplifiée
          </p>
        </div>
      </div>
    </div>
  );
}
