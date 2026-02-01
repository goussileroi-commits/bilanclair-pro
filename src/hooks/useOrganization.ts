import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { Organization, UserRole, Invitation, AppRole, BusinessType } from '@/types';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';

interface CreateOrganizationParams {
  name: string;
  ownerName?: string;
  businessType?: BusinessType;
}

// Priorité des rôles (du plus élevé au plus bas)
const ROLE_PRIORITY: Record<string, number> = {
  admin: 2,
  employee: 1,
};

export const useOrganization = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Récupérer le rôle de l'utilisateur (peut avoir plusieurs rôles, on prend le plus élevé)
  const { data: userRole, isLoading: isLoadingRole } = useQuery({
    queryKey: ['user-role', user?.id],
    queryFn: async () => {
      if (!user) return null;
      
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select('*')
          .eq('user_id', user.id);
        
        if (error) {
          logError('useOrganization.fetchUserRole', error);
          return null;
        }
        
        if (!data || data.length === 0) return null;
        
        // Si plusieurs rôles, prendre celui avec la plus haute priorité
        if (data.length > 1) {
          const sorted = data.sort((a, b) => 
            (ROLE_PRIORITY[b.role as AppRole] || 0) - (ROLE_PRIORITY[a.role as AppRole] || 0)
          );
          return sorted[0] as UserRole;
        }
        
        return data[0] as UserRole;
      } catch (err) {
        logError('useOrganization.fetchUserRole.catch', err);
        return null;
      }
    },
    enabled: !!user,
    staleTime: 30000, // 30 secondes de cache
    retry: 1, // Ne pas réessayer indéfiniment
  });

  // Récupérer l'organisation via user_roles OU directement si l'utilisateur est admin_user_id
  const { data: organization, isLoading: isLoadingOrg, refetch: refetchOrganization } = useQuery({
    queryKey: ['organization', user?.id, userRole?.organization_id],
    queryFn: async () => {
      if (!user) return null;
      
      try {
        // D'abord essayer via le rôle utilisateur
        if (userRole?.organization_id) {
          const { data, error } = await supabase
            .from('organizations')
            .select('*')
            .eq('id', userRole.organization_id)
            .single();
          
          if (!error && data) {
            return data as Organization;
          }
        }
        
        // Sinon, chercher une organisation où l'utilisateur est admin_user_id
        const { data: orgByAdmin, error: orgError } = await supabase
          .from('organizations')
          .select('*')
          .eq('admin_user_id', user.id)
          .order('created_at', { ascending: false })
          .limit(1);
        
        if (orgError) {
          logError('useOrganization.fetchOrganizationByAdmin', orgError);
          return null;
        }
        
        if (orgByAdmin && orgByAdmin.length > 0) {
          return orgByAdmin[0] as Organization;
        }
        
        return null;
      } catch (err) {
        logError('useOrganization.fetchOrganization.catch', err);
        return null;
      }
    },
    enabled: !!user,
    staleTime: 30000,
    retry: 1,
  });

  // Récupérer les invitations (admin seulement)
  const { data: invitations = [], isLoading: isLoadingInvitations } = useQuery({
    queryKey: ['invitations', organization?.id],
    queryFn: async () => {
      if (!organization?.id || userRole?.role !== 'admin') return [];
      
      try {
        const { data, error } = await supabase
          .from('invitations')
          .select('*')
          .eq('organization_id', organization.id)
          .order('created_at', { ascending: false });
        
        if (error) {
          logError('useOrganization.fetchInvitations', error);
          return [];
        }
        return data as Invitation[];
      } catch (err) {
        logError('useOrganization.fetchInvitations.catch', err);
        return [];
      }
    },
    enabled: !!organization?.id && userRole?.role === 'admin',
  });

  // Récupérer les membres de l'organisation (admin seulement)
  const { data: members = [], isLoading: isLoadingMembers } = useQuery({
    queryKey: ['organization-members', organization?.id],
    queryFn: async () => {
      if (!organization?.id || userRole?.role !== 'admin') return [];
      
      try {
        const { data, error } = await supabase
          .from('user_roles')
          .select(`
            *,
            profiles(email)
          `)
          .eq('organization_id', organization.id);
        
        if (error) {
          logError('useOrganization.fetchMembers', error);
          return [];
        }
        return data || [];
      } catch (err) {
        logError('useOrganization.fetchMembers.catch', err);
        return [];
      }
    },
    enabled: !!organization?.id && userRole?.role === 'admin',
  });

  // Créer une organisation (pour nouvel admin)
  const createOrganization = useMutation({
    mutationFn: async (params: CreateOrganizationParams) => {
      if (!user) throw new Error('Non authentifié');

      const { name, ownerName, businessType = 'commerce_general' } = params;

      // Générer un code employé unique
      const employeeCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      
      // Créer l'organisation
      const { data: org, error: orgError } = await supabase
        .from('organizations')
        .insert([{ 
          name, 
          admin_user_id: user.id, 
          employee_code: employeeCode,
          owner_name: ownerName || null,
          business_type: businessType,
        }])
        .select()
        .single();

      if (orgError) throw orgError;

      // Créer le rôle admin pour l'utilisateur
      const { error: roleError } = await supabase
        .from('user_roles')
        .insert([{ 
          user_id: user.id, 
          organization_id: org.id, 
          role: 'admin' as AppRole 
        }]);

      if (roleError) throw roleError;

      return org;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-role'] });
      queryClient.invalidateQueries({ queryKey: ['organization'] });
      toast.success('Organisation créée avec succès');
    },
    onError: (error) => {
      toast.error('Erreur lors de la création de l\'organisation');
      logError('useOrganization.createOrganization', error);
    },
  });

  // Créer une invitation et envoyer l'email
  const createInvitation = useMutation({
    mutationFn: async (email: string) => {
      if (!user || !organization) throw new Error('Non authentifié ou pas d\'organisation');

      const { data, error } = await supabase
        .from('invitations')
        .insert([{
          organization_id: organization.id,
          email,
          invited_by: user.id,
        }])
        .select()
        .single();

      if (error) throw error;

      // Récupérer l'email de l'inviteur
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('user_id', user.id)
        .single();

      // Envoyer l'email d'invitation
      try {
        await supabase.functions.invoke('send-invitation', {
          body: {
            invitationId: data.id,
            email: email,
            token: data.token,
            organizationName: organization.name,
            inviterEmail: profile?.email || user.email,
          },
        });
      } catch (emailError) {
        logError('useOrganization.createInvitation.sendEmail', emailError);
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['invitations'] });
      toast.success('Invitation envoyée par email');
    },
    onError: (error) => {
      toast.error('Erreur lors de la création de l\'invitation');
      logError('useOrganization.createInvitation', error);
    },
  });

  // Accepter une invitation (pour les employés qui s'inscrivent)
  const acceptInvitation = useMutation({
    mutationFn: async (token: string) => {
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase.rpc('accept_invitation_by_token', {
        _token: token,
        _user_id: user.id
      });

      if (error) throw error;
      
      const result = data as { error?: string; success?: boolean; organization_id?: string } | null;
      if (result?.error) {
        throw new Error(result.error);
      }

      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-role'] });
      queryClient.invalidateQueries({ queryKey: ['organization'] });
      toast.success('Invitation acceptée ! Bienvenue dans l\'équipe.');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Erreur lors de l\'acceptation de l\'invitation');
    },
  });

  // Supprimer un membre
  const removeMember = useMutation({
    mutationFn: async (memberId: string) => {
      const { error } = await supabase
        .from('user_roles')
        .delete()
        .eq('id', memberId);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organization-members'] });
      toast.success('Membre supprimé');
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression du membre');
      logError('useOrganization.removeMember', error);
    },
  });

  // L'utilisateur est admin s'il a le rôle admin OU s'il est admin_user_id de l'organisation
  const isAdmin = userRole?.role === 'admin' || (organization && organization.admin_user_id === user?.id);
  const isEmployee = userRole?.role === 'employee';
  const hasOrganization = !!organization;

  return {
    userRole,
    organization,
    invitations,
    members,
    isLoading: isLoadingRole || isLoadingOrg,
    isLoadingInvitations,
    isLoadingMembers,
    isAdmin,
    isEmployee,
    hasOrganization,
    createOrganization,
    createInvitation,
    acceptInvitation,
    removeMember,
  };
};
