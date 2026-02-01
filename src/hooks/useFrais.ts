import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { FraisGlobal, TypeFrais } from '@/types';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';
import { useOnlineStatus } from './useOnlineStatus';
import { offlineStorage } from '@/lib/offlineStorage';
import { syncService } from '@/lib/syncService';
import { useEffect } from 'react';

export const useFrais = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { isOnline } = useOnlineStatus();

  // Sync data from server when coming online
  useEffect(() => {
    if (isOnline && user) {
      syncService.syncFromServer(user.id);
    }
  }, [isOnline, user?.id]);

  const { data: frais = [], isLoading, error } = useQuery({
    queryKey: ['frais', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // If offline, return cached data
      if (!navigator.onLine) {
        console.log('[useFrais] Offline - returning cached data');
        const cachedFrais = await offlineStorage.getItems<FraisGlobal>('frais', user.id);
        return cachedFrais.map(item => ({
          ...item,
          type: item.type as TypeFrais
        }));
      }
      
      const { data, error } = await supabase
        .from('frais_globaux')
        .select('*')
        .eq('user_id', user.id)
        .order('date', { ascending: false });
      
      if (error) throw error;
      
      // Cache data for offline use
      if (data) {
        await offlineStorage.saveItems('frais', data);
      }
      
      // Cast the type field to TypeFrais
      return (data as any[]).map(item => ({
        ...item,
        type: item.type as TypeFrais
      })) as FraisGlobal[];
    },
    enabled: !!user,
  });

  const createFrais = useMutation({
    mutationFn: async (fraisData: Omit<FraisGlobal, 'id' | 'user_id' | 'created_at'>) => {
      if (!user) throw new Error('Non authentifié');
      
      const fraisWithUser = { ...fraisData, user_id: user.id };
      
      // If offline, save locally and queue for sync
      if (!navigator.onLine) {
        const tempId = crypto.randomUUID();
        const offlineFrais: FraisGlobal = {
          ...fraisWithUser,
          id: tempId,
          created_at: new Date().toISOString(),
        };
        
        await offlineStorage.saveItem('frais', offlineFrais);
        await offlineStorage.addPendingOperation({
          type: 'create',
          table: 'frais',
          data: fraisWithUser,
        });
        
        return offlineFrais;
      }
      
      const { data, error } = await supabase
        .from('frais_globaux')
        .insert([fraisWithUser])
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('frais', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['frais'] });
      toast.success(navigator.onLine ? 'Frais ajouté avec succès' : 'Frais ajouté (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de l\'ajout des frais');
      logError('useFrais.createFrais', error);
    },
  });

  const deleteFrais = useMutation({
    mutationFn: async (id: string) => {
      // If offline, delete locally and queue for sync
      if (!navigator.onLine) {
        await offlineStorage.deleteItem('frais', id);
        await offlineStorage.addPendingOperation({
          type: 'delete',
          table: 'frais',
          data: { id },
        });
        return;
      }
      
      const { error } = await supabase
        .from('frais_globaux')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.deleteItem('frais', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['frais'] });
      toast.success(navigator.onLine ? 'Frais supprimé avec succès' : 'Frais supprimé (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression des frais');
      logError('useFrais.deleteFrais', error);
    },
  });

  return {
    frais,
    isLoading,
    error,
    createFrais,
    deleteFrais,
  };
};
