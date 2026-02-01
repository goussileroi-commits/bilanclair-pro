import React, { useState } from 'react';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Trash2, Shield, AlertCircle } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useOrganization } from '@/hooks/useOrganization';
import { toast } from 'sonner';

interface DeleteSaleDialogProps {
  saleId: string;
  saleName: string;
  onDelete: () => void;
}

export const DeleteSaleDialog: React.FC<DeleteSaleDialogProps> = ({
  saleId,
  saleName,
  onDelete,
}) => {
  const { organization, isAdmin } = useOrganization();
  const [isOpen, setIsOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [error, setError] = useState('');

  const handleDelete = async () => {
    // Si c'est un admin, pas besoin de mot de passe
    if (isAdmin) {
      onDelete();
      setIsOpen(false);
      return;
    }

    // Sinon, vérifier le mot de passe de l'admin via Edge Function
    if (!password) {
      setError('Veuillez entrer le mot de passe administrateur');
      return;
    }

    if (!organization?.id) {
      setError('Erreur: Organisation non trouvée');
      return;
    }

    setIsVerifying(true);
    setError('');

    try {
      // Appeler l'Edge Function pour vérifier le mot de passe côté serveur
      const { data, error: fnError } = await supabase.functions.invoke('verify-admin-password', {
        body: { 
          organizationId: organization.id, 
          password: password 
        }
      });

      if (fnError) {
        setError('Erreur de vérification');
        setIsVerifying(false);
        return;
      }

      // Handle rate limiting
      if (data?.rateLimited) {
        setError(data.error || 'Trop de tentatives. Veuillez réessayer plus tard.');
        setIsVerifying(false);
        return;
      }

      if (!data?.verified) {
        setError('Mot de passe incorrect');
        setIsVerifying(false);
        return;
      }

      // Si la vérification réussit, supprimer la vente
      onDelete();
      setIsOpen(false);
      setPassword('');
      toast.success('Vente supprimée avec l\'autorisation de l\'administrateur');
    } catch (err) {
      setError('Erreur lors de la vérification');
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <AlertDialog open={isOpen} onOpenChange={(open) => {
      setIsOpen(open);
      if (!open) {
        setPassword('');
        setError('');
      }
    }}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" title="Supprimer">
          <Trash2 className="w-4 h-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-destructive" />
            Suppression sécurisée
          </AlertDialogTitle>
          <AlertDialogDescription>
            {isAdmin 
              ? `Voulez-vous vraiment supprimer la vente "${saleName}" ?`
              : `Pour supprimer la vente "${saleName}", veuillez entrer le mot de passe de l'administrateur.`
            }
          </AlertDialogDescription>
        </AlertDialogHeader>

        {!isAdmin && (
          <div className="py-4">
            <Label htmlFor="adminPassword">Mot de passe administrateur</Label>
            <Input
              id="adminPassword"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError('');
              }}
              placeholder="••••••••"
              className="mt-2"
            />
            {error && (
              <p className="flex items-center gap-1 text-sm text-destructive mt-2">
                <AlertCircle className="w-4 h-4" />
                {error}
              </p>
            )}
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel>Annuler</AlertDialogCancel>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={isVerifying}
          >
            {isVerifying ? 'Vérification...' : 'Supprimer'}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
