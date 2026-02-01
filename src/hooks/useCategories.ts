import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/hooks/useOrganization';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';
import { useOnlineStatus } from './useOnlineStatus';
import { offlineStorage } from '@/lib/offlineStorage';

export interface Category {
  id: string;
  user_id: string;
  organization_id: string | null;
  nom: string;
  couleur: string;
  icone: string;
  created_at: string;
}

export const useCategories = () => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  const queryClient = useQueryClient();
  const { isOnline } = useOnlineStatus();

  const { data: categories = [], isLoading, error } = useQuery({
    queryKey: ['categories', user?.id, organization?.id],
    queryFn: async () => {
      if (!user) return [];
      
      // If offline, return cached data
      if (!navigator.onLine) {
        console.log('[useCategories] Offline - returning cached data');
        const cachedCategories = await offlineStorage.getItems<Category>('categories', user.id);
        // Filter by organization if applicable
        if (organization) {
          return cachedCategories.filter(c => c.organization_id === organization.id);
        }
        return cachedCategories.filter(c => c.organization_id === null);
      }
      
      let query = supabase
        .from('categories')
        .select('*')
        .order('nom', { ascending: true });
      
      if (organization) {
        query = query.eq('organization_id', organization.id);
      } else {
        query = query.is('organization_id', null).eq('user_id', user.id);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      
      // Cache data for offline use
      if (data) {
        await offlineStorage.saveItems('categories', data);
      }
      
      return data as Category[];
    },
    enabled: !!user,
  });

  const createCategory = useMutation({
    mutationFn: async (category: { nom: string; couleur: string; icone?: string }) => {
      if (!user) throw new Error('Non authentifié');
      
      const categoryData = { 
        ...category, 
        user_id: user.id,
        organization_id: organization?.id || null,
      };
      
      // If offline, save locally and queue for sync
      if (!navigator.onLine) {
        const tempId = crypto.randomUUID();
        const offlineCategory: Category = {
          ...categoryData,
          id: tempId,
          icone: category.icone || 'Package',
          created_at: new Date().toISOString(),
        };
        
        await offlineStorage.saveItem('categories', offlineCategory);
        await offlineStorage.addPendingOperation({
          type: 'create',
          table: 'categories',
          data: categoryData,
        });
        
        return offlineCategory;
      }
      
      const { data, error } = await supabase
        .from('categories')
        .insert([categoryData])
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('categories', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(navigator.onLine ? 'Catégorie créée avec succès' : 'Catégorie créée (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la création de la catégorie');
      logError('useCategories.createCategory', error);
    },
  });

  const updateCategory = useMutation({
    mutationFn: async (category: { id: string; nom?: string; couleur?: string; icone?: string }) => {
      const { id, ...updates } = category;
      
      // If offline, update locally and queue for sync
      if (!navigator.onLine) {
        const cachedCategories = await offlineStorage.getItems<Category>('categories', user?.id || '');
        const currentCategory = cachedCategories.find(c => c.id === id);
        
        if (currentCategory) {
          const updatedCategory = { ...currentCategory, ...updates };
          await offlineStorage.saveItem('categories', updatedCategory);
          await offlineStorage.addPendingOperation({
            type: 'update',
            table: 'categories',
            data: { id, ...updates },
          });
          return updatedCategory;
        }
        throw new Error('Catégorie non trouvée dans le cache');
      }
      
      const { data, error } = await supabase
        .from('categories')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.saveItem('categories', data);
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      toast.success(navigator.onLine ? 'Catégorie mise à jour' : 'Catégorie mise à jour (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la mise à jour');
      logError('useCategories.updateCategory', error);
    },
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      // If offline, delete locally and queue for sync
      if (!navigator.onLine) {
        await offlineStorage.deleteItem('categories', id);
        await offlineStorage.addPendingOperation({
          type: 'delete',
          table: 'categories',
          data: { id },
        });
        return;
      }
      
      const { error } = await supabase
        .from('categories')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      // Update local cache
      await offlineStorage.deleteItem('categories', id);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['categories'] });
      queryClient.invalidateQueries({ queryKey: ['produits'] });
      toast.success(navigator.onLine ? 'Catégorie supprimée' : 'Catégorie supprimée (hors ligne)');
    },
    onError: (error) => {
      toast.error('Erreur lors de la suppression');
      logError('useCategories.deleteCategory', error);
    },
  });

  return {
    categories,
    isLoading,
    error,
    createCategory,
    updateCategory,
    deleteCategory,
  };
};
