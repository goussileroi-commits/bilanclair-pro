import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Key, Copy, Check, Save, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { toast } from 'sonner';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { logError } from '@/lib/logger';

export function EmployeePasswordSettings() {
  const { organization } = useOrganization();
  const queryClient = useQueryClient();
  
  const [newPassword, setNewPassword] = useState('');
  const [copied, setCopied] = useState(false);

  // Fetch current organization password status using secure RPC
  const { data: orgDetails, isLoading } = useQuery({
    queryKey: ['organization-password-status', organization?.id],
    queryFn: async () => {
      if (!organization?.id) return null;
      
      const { data, error } = await supabase.rpc('get_employee_password_status', {
        _org_id: organization.id
      });
      
      if (error) {
        logError('EmployeePasswordSettings.fetchStatus', error);
        throw error;
      }
      
      return data as {
        has_password: boolean;
        employee_code: string;
        error?: string;
      };
    },
    enabled: !!organization?.id,
  });

  // Use secure RPC function to set hashed password
  const updatePassword = useMutation({
    mutationFn: async (password: string) => {
      if (!organization?.id) throw new Error('Organisation non trouvée');
      
      const { data, error } = await supabase.rpc('set_employee_password', {
        _org_id: organization.id,
        _password: password
      });
      
      if (error) throw error;
      
      const result = data as { success?: boolean; error?: string };
      if (result.error) {
        throw new Error(result.error);
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-password-status'] });
      setNewPassword('');
      toast.success('Mot de passe employé mis à jour (hashé de manière sécurisée)');
    },
    onError: (error) => {
      logError('EmployeePasswordSettings.updatePassword', error);
      toast.error(error instanceof Error ? error.message : 'Erreur lors de la mise à jour du mot de passe');
    },
  });

  const handleCopyCode = () => {
    if (orgDetails?.employee_code) {
      navigator.clipboard.writeText(orgDetails.employee_code);
      setCopied(true);
      toast.success('Code copié !');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleSavePassword = () => {
    if (newPassword.length < 4) {
      toast.error('Le mot de passe doit contenir au moins 4 caractères');
      return;
    }
    updatePassword.mutate(newPassword);
  };

  if (isLoading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="w-6 h-6 animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base flex items-center gap-2">
          <Key className="w-4 h-4" />
          Accès Employés
        </CardTitle>
        <CardDescription>
          Configurez l'accès sécurisé pour vos employés
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Code organisation */}
        <div className="space-y-2">
          <Label>Code organisation</Label>
          <div className="flex items-center gap-2">
            <div className="flex-1 p-3 bg-muted rounded-lg font-mono text-lg tracking-widest">
              {orgDetails?.employee_code || '------'}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyCode}
              disabled={!orgDetails?.employee_code}
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Partagez ce code avec vos employés pour qu'ils puissent se connecter
          </p>
        </div>

        {/* Statut mot de passe - Plus d'affichage du mot de passe en clair */}
        <div className="space-y-2">
          <Label>Mot de passe employé</Label>
          <div className="flex items-center gap-2">
            {orgDetails?.has_password ? (
              <Badge variant="default" className="bg-green-600">Configuré (hashé)</Badge>
            ) : (
              <Badge variant="destructive">Non configuré</Badge>
            )}
          </div>
          <p className="text-xs text-muted-foreground">
            Le mot de passe est stocké de manière sécurisée (hashé avec bcrypt)
          </p>
        </div>

        {/* Définir/Modifier mot de passe */}
        <div className="space-y-2">
          <Label htmlFor="new-password">
            {orgDetails?.has_password ? 'Nouveau mot de passe' : 'Définir le mot de passe'}
          </Label>
          <div className="flex gap-2">
            <Input
              id="new-password"
              type="password"
              placeholder="Entrez le mot de passe employé"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
            <Button 
              onClick={handleSavePassword}
              disabled={updatePassword.isPending || newPassword.length < 4}
            >
              {updatePassword.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Save className="w-4 h-4" />
              )}
            </Button>
          </div>
          <p className="text-xs text-muted-foreground">
            Ce mot de passe est partagé par tous les employés de l'organisation
          </p>
        </div>

        {!orgDetails?.has_password && (
          <Alert>
            <Key className="w-4 h-4" />
            <AlertDescription>
              Vous devez définir un mot de passe employé avant que vos employés puissent se connecter.
            </AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  );
}
