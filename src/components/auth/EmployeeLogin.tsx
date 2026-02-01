import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { UserCircle, Lock, Building2, Loader2, ArrowLeft } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { toast } from 'sonner';
import { z } from 'zod';
import { logError } from '@/lib/logger';

const nameSchema = z.string().min(2, 'Le nom doit contenir au moins 2 caractères').max(50, 'Le nom est trop long');
const codeSchema = z.string().min(1, 'Code requis').max(10, 'Code trop long');
const passwordSchema = z.string().min(1, 'Le mot de passe est requis');

export function EmployeeLogin() {
  const navigate = useNavigate();
  const { setEmployeeSession } = useEmployeeSession();
  
  const [employeeName, setEmployeeName] = useState('');
  const [orgCode, setOrgCode] = useState('');
  const [password, setPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    try {
      nameSchema.parse(employeeName.trim());
    } catch {
      toast.error('Le nom doit contenir entre 2 et 50 caractères');
      return false;
    }
    try {
      codeSchema.parse(orgCode.trim().toUpperCase());
    } catch {
      toast.error('Le code organisation doit contenir exactement 6 caractères');
      return false;
    }
    try {
      passwordSchema.parse(password);
    } catch {
      toast.error('Le mot de passe est requis');
      return false;
    }
    return true;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validateForm()) return;

    setIsSubmitting(true);
    
    try {
      const { data, error } = await supabase.rpc('verify_employee_login', {
        _code: orgCode.trim().toUpperCase(),
        _password: password,
        _employee_name: employeeName.trim()
      });

      if (error) throw error;

      const result = data as { 
        error?: string; 
        success?: boolean; 
        organization_id?: string;
        organization_name?: string;
        employee_id?: string;
        employee_name?: string;
        session_token?: string;
        is_first_login?: boolean;
      } | null;

      if (result?.error) {
        toast.error(result.error);
        return;
      }

      if (result?.success && result.session_token) {
        // Notifier l'admin de la connexion (en arrière-plan)
        try {
          await supabase.functions.invoke('notify-employee-login', {
            body: {
              organization_id: result.organization_id,
              employee_id: result.employee_id,
              employee_name: result.employee_name,
              is_first_login: result.is_first_login || false
            }
          });
        } catch (notifyError) {
          // Ne pas bloquer la connexion si la notification échoue
          logError('EmployeeLogin.notifyAdmin', notifyError);
        }

        setEmployeeSession({
          organizationId: result.organization_id!,
          organizationName: result.organization_name!,
          employeeId: result.employee_id!,
          employeeName: result.employee_name!,
          sessionToken: result.session_token
        });
        toast.success(`Bienvenue, ${result.employee_name} !`);
        navigate('/ventes', { replace: true });
      }
    } catch (error) {
      logError('EmployeeLogin.handleSubmit', error);
      toast.error('Erreur lors de la connexion');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md animate-fade-in">
        <Button variant="ghost" onClick={() => navigate('/')} className="mb-4">
          <ArrowLeft className="w-4 h-4 mr-2" />
          Retour
        </Button>

        <div className="flex flex-col items-center mb-8">
          <div className="flex items-center justify-center w-16 h-16 rounded-2xl mb-4 shadow-lg bg-secondary text-secondary-foreground">
            <UserCircle className="w-8 h-8" />
          </div>
          <h1 className="text-3xl font-bold text-foreground">BilanApp</h1>
          <p className="text-muted-foreground mt-1">Mode Employé</p>
        </div>

        <Card className="border-border shadow-xl">
          <form onSubmit={handleSubmit}>
            <CardHeader>
              <CardTitle>Connexion Employé</CardTitle>
              <CardDescription>
                Entrez vos informations pour accéder aux ventes
              </CardDescription>
            </CardHeader>
            
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="employee-name">Votre nom</Label>
                <div className="relative">
                  <UserCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="employee-name"
                    type="text"
                    placeholder="Jean Dupont"
                    value={employeeName}
                    onChange={(e) => setEmployeeName(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="org-code">Code organisation</Label>
                <div className="relative">
                  <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="org-code"
                    type="text"
                    placeholder="Votre code"
                    value={orgCode}
                    onChange={(e) => setOrgCode(e.target.value.toUpperCase())}
                    className="pl-10 uppercase"
                    required
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  Demandez ce code à votre administrateur
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="employee-password">Mot de passe employé</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="employee-password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>
            </CardContent>

            <CardFooter>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Se connecter
              </Button>
            </CardFooter>
          </form>
        </Card>
      </div>
    </div>
  );
}
