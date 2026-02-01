import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';

/**
 * Configuration pour les opérations CRUD génériques
 */
export interface CrudConfig<T> {
  tableName: string;
  queryKey: string[];
  filterField?: string; // e.g., 'organization_id'
  filterValue?: string | null;
  realTimeChannel?: string;
}

/**
 * Hook générique pour les queries CRUD
 * @param config Configuration pour l'opération
 * @param fetchFn Fonction personnalisée pour fetch (optionnel)
 * @returns { data, isLoading, error }
 */
export const useCrudQuery = <T,>(
  config: CrudConfig<T>,
  fetchFn?: () => Promise<T[]>,
) => {
  const queryClient = useQueryClient();

  const { data, isLoading, error } = useQuery({
    queryKey: config.queryKey,
    queryFn: async () => {
      try {
        if (fetchFn) {
          return await fetchFn();
        }

        let query = supabase.from(config.tableName as any).select('*');

        if (config.filterField && config.filterValue) {
          query = query.eq(config.filterField, config.filterValue);
        }

        const { data, error } = await query;

        if (error) throw error;
        return data as T[];
      } catch (err) {
        logError(`Error fetching ${config.tableName}`, err);
        throw err;
      }
    },
  });

  // Setup realtime subscription
  useEffect(() => {
    if (!config.realTimeChannel) return;

    const channel = supabase
      .channel(config.realTimeChannel)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: config.tableName,
          ...(config.filterField &&
            config.filterValue && {
              filter: `${config.filterField}=eq.${config.filterValue}`,
            }),
        },
        () => {
          queryClient.invalidateQueries({ queryKey: config.queryKey });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [config.realTimeChannel, config.filterField, config.filterValue, config.queryKey, queryClient]);

  return { data, isLoading, error };
};

/**
 * Hook générique pour les mutations CRUD
 */
export interface CrudMutationConfig<T> {
  tableName: string;
  queryKey: string[];
}

export const useCrudMutation = <T, U = Partial<T>>(
  config: CrudMutationConfig<T>,
) => {
  const queryClient = useQueryClient();

  // INSERT
  const createMutation = useMutation({
    mutationFn: async (data: T) => {
      const { data: result, error } = await supabase
        .from(config.tableName as any)
        .insert([data] as any)
        .select();

      if (error) throw error;
      return result?.[0] as T;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKey });
      toast.success(`${config.tableName} créé avec succès`);
    },
    onError: (error) => {
      logError(`Error creating ${config.tableName}`, error);
      toast.error(`Erreur lors de la création de ${config.tableName}`);
    },
  });

  // UPDATE
  const updateMutation = useMutation({
    mutationFn: async ({ id, ...data }: U & { id: string }) => {
      const { data: result, error } = await supabase
        .from(config.tableName as any)
        .update(data as any)
        .eq('id', id)
        .select();

      if (error) throw error;
      return result?.[0] as T;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKey });
      toast.success(`${config.tableName} mis à jour avec succès`);
    },
    onError: (error) => {
      logError(`Error updating ${config.tableName}`, error);
      toast.error(`Erreur lors de la mise à jour de ${config.tableName}`);
    },
  });

  // DELETE
  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from(config.tableName as any)
        .delete()
        .eq('id', id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: config.queryKey });
      toast.success(`${config.tableName} supprimé avec succès`);
    },
    onError: (error) => {
      logError(`Error deleting ${config.tableName}`, error);
      toast.error(`Erreur lors de la suppression de ${config.tableName}`);
    },
  });

  return {
    createMutation,
    updateMutation,
    deleteMutation,
  };
};
