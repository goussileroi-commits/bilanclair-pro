import React, { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Loader2, AlertTriangle, Trash2, ShieldCheck } from 'lucide-react';
import { logError } from '@/lib/logger';

interface Employee {
  id: string;
  name: string;
}

interface EmployeeDeleteDialogProps {
  employee: Employee | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const EmployeeDeleteDialog: React.FC<EmployeeDeleteDialogProps> = ({
  employee,
  open,
  onOpenChange,
}) => {
  const { organization } = useOrganization();
  const queryClient = useQueryClient();
  
  const [step, setStep] = useState<'password' | 'options'>('password');
  const [password, setPassword] = useState('');
  const [deleteOption, setDeleteOption] = useState<'keep-sales' | 'delete-sales'>('keep-sales');
  const [isVerifying, setIsVerifying] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const resetState = () => {
    setStep('password');
    setPassword('');
    setDeleteOption('keep-sales');
    setPasswordError(null);
  };

  const handleClose = () => {
    resetState();
    onOpenChange(false);
  };

  const verifyPassword = async () => {
    if (!organization?.id || !password) return;
    
    setIsVerifying(true);
    setPasswordError(null);
    
    try {
      const { data, error } = await supabase.functions.invoke('verify-admin-password', {
        body: { 
          organizationId: organization.id,
          password 
        },
      });

      if (error) throw error;
      
      // L'edge function renvoie "verified" et non "valid"
      if (data?.verified) {
        setStep('options');
      } else {
        setPasswordError(data?.error || 'Mot de passe incorrect');
      }
    } catch (error) {
      logError('EmployeeDeleteDialog.verifyPassword', error);
      setPasswordError('Erreur lors de la vérification');
    } finally {
      setIsVerifying(false);
    }
  };

  const handleDelete = async () => {
    if (!employee || !organization?.id) return;
    
    setIsDeleting(true);
    
    try {
      // Use the secure RPC function that bypasses RLS
      const { data, error } = await supabase.rpc('delete_employee', {
        _employee_id: employee.id,
        _organization_id: organization.id,
        _delete_sales: deleteOption === 'delete-sales'
      });

      if (error) throw error;
      
      const result = data as { success: boolean; error?: string; deleted?: string };
      
      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de la suppression');
      }
      
      // Invalider les caches
      queryClient.invalidateQueries({ queryKey: ['employees-list'] });
      queryClient.invalidateQueries({ queryKey: ['ventes'] });
      queryClient.invalidateQueries({ queryKey: ['employee-sales'] });
      
      toast.success(
        deleteOption === 'delete-sales'
          ? `${employee.name} et ses ventes ont été supprimés`
          : `${employee.name} a été supprimé (ventes conservées)`
      );
      
      handleClose();
    } catch (error) {
      logError('EmployeeDeleteDialog.handleDelete', error);
      toast.error('Erreur lors de la suppression');
    } finally {
      setIsDeleting(false);
    }
  };

  if (!employee) return null;

  return (
    <Dialog open={open} onOpenChange={(isOpen) => {
      if (!isOpen) handleClose();
      else onOpenChange(true);
    }}>
      <DialogContent className="sm:max-w-md">
        {step === 'password' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-primary" />
                Vérification administrateur
              </DialogTitle>
              <DialogDescription>
                Entrez le mot de passe administrateur pour supprimer cet employé
              </DialogDescription>
            </DialogHeader>

            <div className="py-4 space-y-4">
              <div className="p-3 rounded-lg bg-muted">
                <p className="text-sm font-medium">Employé à supprimer :</p>
                <p className="text-lg font-semibold">{employee.name}</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-password">Mot de passe administrateur</Label>
                <Input
                  id="admin-password"
                  type="password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    setPasswordError(null);
                  }}
                  placeholder="••••••••"
                  onKeyDown={(e) => e.key === 'Enter' && verifyPassword()}
                />
                {passwordError && (
                  <p className="text-sm text-destructive">{passwordError}</p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={handleClose}>
                Annuler
              </Button>
              <Button 
                onClick={verifyPassword}
                disabled={isVerifying || !password}
              >
                {isVerifying && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                Continuer
              </Button>
            </div>
          </>
        )}

        {step === 'options' && (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2 text-destructive">
                <AlertTriangle className="w-5 h-5" />
                Supprimer {employee.name}
              </DialogTitle>
              <DialogDescription>
                Choisissez ce que vous souhaitez faire avec les ventes de cet employé
              </DialogDescription>
            </DialogHeader>

            <div className="py-4">
              <RadioGroup
                value={deleteOption}
                onValueChange={(value) => setDeleteOption(value as 'keep-sales' | 'delete-sales')}
                className="space-y-3"
              >
                <div className="flex items-start space-x-3 p-3 rounded-lg border hover:bg-muted/50 cursor-pointer">
                  <RadioGroupItem value="keep-sales" id="keep-sales" className="mt-1" />
                  <Label htmlFor="keep-sales" className="cursor-pointer flex-1">
                    <span className="font-medium">Conserver les ventes</span>
                    <p className="text-sm text-muted-foreground mt-1">
                      L'employé sera supprimé mais ses ventes resteront dans les bilans et statistiques
                    </p>
                  </Label>
                </div>
                <div className="flex items-start space-x-3 p-3 rounded-lg border border-destructive/50 hover:bg-destructive/5 cursor-pointer">
                  <RadioGroupItem value="delete-sales" id="delete-sales" className="mt-1" />
                  <Label htmlFor="delete-sales" className="cursor-pointer flex-1">
                    <span className="font-medium text-destructive">Supprimer les ventes</span>
                    <p className="text-sm text-muted-foreground mt-1">
                      L'employé ET toutes ses ventes seront définitivement supprimés
                    </p>
                  </Label>
                </div>
              </RadioGroup>
            </div>

            <div className="flex justify-end gap-2 pt-4">
              <Button variant="outline" onClick={() => setStep('password')}>
                Retour
              </Button>
              <Button 
                variant="destructive"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? (
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                ) : (
                  <Trash2 className="w-4 h-4 mr-2" />
                )}
                Supprimer
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
