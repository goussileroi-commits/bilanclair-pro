import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useOrganization } from '@/hooks/useOrganization';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { BusinessTypeSelector } from '@/components/onboarding/BusinessTypeSelector';
import { BUSINESS_TYPES, BusinessType } from '@/types';
import { Building2, User, Briefcase, Pencil, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';

export const OrganizationSettings: React.FC = () => {
  const { organization } = useOrganization();
  const queryClient = useQueryClient();
  
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [ownerName, setOwnerName] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('commerce_general');

  useEffect(() => {
    if (organization) {
      setOrgName(organization.name || '');
      setOwnerName(organization.owner_name || '');
      setBusinessType((organization.business_type as BusinessType) || 'commerce_general');
    }
  }, [organization]);

  const handleSave = async () => {
    if (!organization?.id) return;
    
    setIsSaving(true);
    try {
      const { error } = await supabase
        .from('organizations')
        .update({
          name: orgName,
          owner_name: ownerName || null,
          business_type: businessType,
        })
        .eq('id', organization.id);

      if (error) throw error;

      queryClient.invalidateQueries({ queryKey: ['organization'] });
      toast.success('Informations mises à jour');
      setIsDialogOpen(false);
    } catch (error) {
      logError('OrganizationSettings.handleSave', error);
      toast.error('Erreur lors de la mise à jour');
    } finally {
      setIsSaving(false);
    }
  };

  if (!organization) return null;

  const currentBusinessType = BUSINESS_TYPES.find(t => t.value === organization.business_type);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-base flex items-center gap-2">
              <Building2 className="w-4 h-4" />
              Entreprise
            </CardTitle>
            <CardDescription>
              Informations de votre entreprise
            </CardDescription>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" size="sm">
                <Pencil className="w-4 h-4 mr-2" />
                Modifier
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Modifier l'entreprise</DialogTitle>
                <DialogDescription>
                  Modifiez les informations de votre entreprise
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-4 py-4">
                <div className="space-y-2">
                  <Label htmlFor="edit-org-name" className="flex items-center gap-2">
                    <Building2 className="w-4 h-4" />
                    Nom de l'entreprise
                  </Label>
                  <Input
                    id="edit-org-name"
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Mon entreprise"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="edit-owner-name" className="flex items-center gap-2">
                    <User className="w-4 h-4" />
                    Nom du propriétaire
                  </Label>
                  <Input
                    id="edit-owner-name"
                    value={ownerName}
                    onChange={(e) => setOwnerName(e.target.value)}
                    placeholder="Jean Dupont"
                  />
                </div>

                <div className="space-y-2">
                  <Label className="flex items-center gap-2">
                    <Briefcase className="w-4 h-4" />
                    Type de métier
                  </Label>
                  <BusinessTypeSelector
                    value={businessType}
                    onChange={setBusinessType}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Annuler
                </Button>
                <Button onClick={handleSave} disabled={isSaving}>
                  {isSaving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
                  Enregistrer
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-3">
            <Building2 className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm">Nom</span>
          </div>
          <span className="font-medium">{organization.name}</span>
        </div>
        
        {organization.owner_name && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <User className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">Propriétaire</span>
            </div>
            <span className="font-medium">{organization.owner_name}</span>
          </div>
        )}
        
        {currentBusinessType && (
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
            <div className="flex items-center gap-3">
              <Briefcase className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm">Type de métier</span>
            </div>
            <span className="font-medium">{currentBusinessType.label}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};
