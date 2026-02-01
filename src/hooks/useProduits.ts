import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from './useOrganization';
import { Produit } from '@/types';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';
import { useOnlineStatus } from './useOnlineStatus';
import { offlineStorage } from '@/lib/offlineStorage';
import { syncService } from '@/lib/syncService';
import { useEffect } from 'react';

export const useProduits = () => {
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

  // Realtime subscription for organization products
  useEffect(() => {
    if (!organization?.id) return;

    const channel = supabase
      .channel('produits-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'produits',
          filter: `organization_id=eq.${organization.id}`,
        },
        (payload) => {
          console.log('[useProduits] Realtime update:', payload.eventType);
          // Invalidate queries to refetch fresh data
          queryClient.invalidateQueries({ queryKey: ['produits'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [organization?.id, queryClient]);

  const { data: produits = [], isLoading, error } = useQuery({
    queryKey: ['produits', user?.id, organization?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // If offline, return cached data
      if (!navigator.onLine) {
        console.log('[useProduits] Offline - returning cached data');
        return await offlineStorage.getItems<Produit>('produits', user.id);
      }
      
      // Requête qui récupère les produits de l'utilisateur OU de son organisation
      let query = supabase.from('produits').select('*');
      
      if (organization?.id) {
        // Si l'utilisateur est dans une organisation, récupérer les produits de l'organisation
        // OU les produits personnels sans organisation
        query = query.or(`organization_id.eq.${organization.id},and(user_id.eq.${user.id},organization_id.is.null)`);
      } else {
        // Utilisateur sans organisation - récupérer ses produits personnels
        query = query.eq('user_id', user.id);
      }
      
      const { data, error } = await query.order('date_creation', { ascending: false });
      
      if (error) throw error;
      
      // Cache data for offline use
      if (data) {
        await offlineStorage.saveItems('produits', data);
      }
      
      return data as Produit[];
    },
    enabled: !!user,
    staleTime: 1000 * 30, // Consider data fresh for 30 seconds
    refetchOnWindowFocus: true,
  });

  const createProduit = useMutation({
    mutationFn: async (produit: Omit<Produit, 'id' | 'user_id' | 'date_creation' | 'updated_at' | 'a_des_ventes'>) => {
      if (!user) throw new Error('Non authentifié');
      
      // Associer le produit à l'organisation si l'utilisateur en a une
      const produitData = { 
        ...produit, 
        user_id: user.id,
        organization_id: organization?.id || null 
      };
      
      // If offline, save locally and queue for sync
      if (!navigator.onLine) {
        const tempId = crypto.randomUUID();
        const offlineProduit: Produit = {
          ...produitData,
          id: tempId,
          date_creation: new Date().toISOString(),
          updated_at: new Date().toISOString(),
          a_des_ventes: false,
        };
        
        await offlineStorage.saveItem('produits', offlineProduit);
        await offlineStorage.addPendingOperation({
          type: 'create',
          table: 'produits',
          data: produitData,
        });
        
        return offlineProduit;
      }
      
      const { data, error } = await supabase
        .from('produits')
        .insert([produitData])
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('produits', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produits'] });
      toast.success(navigator.onLine ? 'Produit ajouté avec succès' : 'Produit ajouté (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de l\'ajout du produit');
      logError('useProduits.createProduit', error);
    },
  });

  const updateProduit = useMutation({
    mutationFn: async ({ id, ...produit }: Partial<Produit> & { id: string }) => {
      // If offline, update locally and queue for sync
      if (!navigator.onLine) {
        // Get current product from cache
        const cachedProduits = await offlineStorage.getItems<Produit>('produits', user?.id || '');
        const currentProduit = cachedProduits.find(p => p.id === id);
        
        if (currentProduit) {
          const updatedProduit = { ...currentProduit, ...produit, updated_at: new Date().toISOString() };
          await offlineStorage.saveItem('produits', updatedProduit);
          await offlineStorage.addPendingOperation({
            type: 'update',
            table: 'produits',
            data: { id, ...produit },
          });
          return updatedProduit;
        }
        throw new Error('Produit non trouvé dans le cache');
      }
      
      const { data, error } = await supabase
        .from('produits')
        .update(produit)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('produits', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produits'] });
      toast.success(navigator.onLine ? 'Produit modifié avec succès' : 'Produit modifié (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la modification du produit');
      logError('useProduits.updateProduit', error);
    },
  });

  const deleteProduit = useMutation({
    mutationFn: async (id: string) => {
      // If offline, delete locally and queue for sync
      if (!navigator.onLine) {
        await offlineStorage.deleteItem('produits', id);
        await offlineStorage.addPendingOperation({
          type: 'delete',
          table: 'produits',
          data: { id },
        });
        return;
      }
      
      const { error } = await supabase
        .from('produits')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.deleteItem('produits', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['produits'] });
      toast.success(navigator.onLine ? 'Produit supprimé avec succès' : 'Produit supprimé (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression du produit');
      logError('useProduits.deleteProduit', error);
    },
  });

  return {
    produits,
    isLoading,
    error,
    createProduit,
    updateProduit,
    deleteProduit,
  };
};
