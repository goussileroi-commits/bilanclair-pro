import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from './useOrganization';
import { Vente } from '@/types';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';
import { useOnlineStatus } from './useOnlineStatus';
import { offlineStorage } from '@/lib/offlineStorage';
import { syncService } from '@/lib/syncService';
import { useEffect } from 'react';

export const useVentes = () => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  const queryClient = useQueryClient();
  const { isOnline } = useOnlineStatus();

  // Sync data from server when coming online
  useEffect(() => {
    if (isOnline && user) {
      syncService.syncFromServer(user.id);
    }
  }, [isOnline, user?.id]);

  // Realtime subscription for organization sales
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel('ventes-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ventes',
          filter: `organization_id=eq.${organization.id}`,
        },
        (payload) => {
          console.log('[useVentes] Realtime update:', payload.eventType);
          // Invalidate queries to refetch fresh data
          queryClient.invalidateQueries({ queryKey: ['ventes'] });
          queryClient.invalidateQueries({ queryKey: ['produits'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const { data: ventes = [], isLoading, error } = useQuery({
    queryKey: ['ventes', user?.id, organization?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // If offline, return cached data
      if (!navigator.onLine) {
        console.log('[useVentes] Offline - returning cached data');
        return await offlineStorage.getItems<Vente>('ventes', user.id);
      }
      
      // Requête qui récupère les ventes de l'utilisateur OU de son organisation
      let query = supabase.from('ventes').select('*');
      
      if (organization?.id) {
        // Si l'utilisateur est dans une organisation, récupérer les ventes de l'organisation
        query = query.or(`organization_id.eq.${organization.id},and(user_id.eq.${user.id},organization_id.is.null)`);
      } else {
        // Utilisateur sans organisation - récupérer ses ventes personnelles
        query = query.eq('user_id', user.id);
      }
      
      const { data, error } = await query
        .order('date', { ascending: false })
        .order('heure', { ascending: false });
      
      if (error) throw error;
      
      // Cache data for offline use
      if (data) {
        await offlineStorage.saveItems('ventes', data);
      }
      
      return data as Vente[];
    },
    enabled: !!user,
    staleTime: 1000 * 30, // Consider data fresh for 30 seconds
    refetchOnWindowFocus: true,
  });

  const createVente = useMutation({
    mutationFn: async (vente: Omit<Vente, 'id' | 'user_id' | 'created_at'>) => {
      if (!user) throw new Error('Non authentifié');
      
      // Associer la vente à l'organisation si l'utilisateur en a une
      const venteData = { 
        ...vente, 
        user_id: user.id,
        organization_id: organization?.id || null 
      };
      
      // If offline, save locally and queue for sync
      if (!navigator.onLine) {
        const tempId = crypto.randomUUID();
        const offlineVente: Vente = {
          ...venteData,
          id: tempId,
          created_at: new Date().toISOString(),
        };
        
        await offlineStorage.saveItem('ventes', offlineVente);
        await offlineStorage.addPendingOperation({
          type: 'create',
          table: 'ventes',
          data: venteData,
        });
        
        return offlineVente;
      }
      
      const { data, error } = await supabase
        .from('ventes')
        .insert([venteData])
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('ventes', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ventes'] });
      queryClient.invalidateQueries({ queryKey: ['produits'] });
      toast.success(navigator.onLine ? 'Vente enregistrée avec succès' : 'Vente enregistrée (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de l\'enregistrement de la vente');
      logError('useVentes.createVente', error);
    },
  });

  const deleteVente = useMutation({
    mutationFn: async (id: string) => {
      // If offline, delete locally and queue for sync
      if (!navigator.onLine) {
        await offlineStorage.deleteItem('ventes', id);
        await offlineStorage.addPendingOperation({
          type: 'delete',
          table: 'ventes',
          data: { id },
        });
        return;
      }
      
      const { error } = await supabase
        .from('ventes')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.deleteItem('ventes', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['ventes'] });
      toast.success(navigator.onLine ? 'Vente supprimée avec succès' : 'Vente supprimée (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression de la vente');
      logError('useVentes.deleteVente', error);
    },
  });

  return {
    ventes,
    isLoading,
    error,
    createVente,
    deleteVente,
  };
};
