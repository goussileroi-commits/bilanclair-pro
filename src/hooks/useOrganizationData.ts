import { useCrudQuery, useCrudMutation, type CrudConfig } from './useCrudBase';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from './useOrganization';
import { useOnlineStatus } from './useOnlineStatus';
import { useEffect } from 'react';
import { syncService } from '@/lib/syncService';
import { Produit, Vente, FraisGlobal } from '@/types';

/**
 * Hook réutilisable pour les données d'une organisation
 * Utilise une logique commune pour sync offline, realtime, etc.
 */
export const useOrganizationData = <T,>(
  tableName: string,
  queryKeyPrefix: string,
) => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  const { isOnline } = useOnlineStatus();

  // Sync from server when coming online
  useEffect(() => {
    if (isOnline && user) {
      syncService.syncFromServer(user.id);
    }
  }, [isOnline, user?.id]);

  const config: CrudConfig<T> = {
    tableName,
    queryKey: [queryKeyPrefix, organization?.id],
    filterField: 'organization_id',
    filterValue: organization?.id || null,
    realTimeChannel: `${queryKeyPrefix}-${organization?.id}-realtime`,
  };

  const queryResult = useCrudQuery(config);
  const { createMutation, updateMutation, deleteMutation } = useCrudMutation({ tableName, queryKey: config.queryKey });

  return {
    data: queryResult.data,
    isLoading: queryResult.isLoading,
    error: queryResult.error,
    // Mutations (matches old API: createProduit, updateProduit, deleteProduit)
    createMutation,
    updateMutation,
    deleteMutation,
    // Short aliases for convenience
    create: createMutation,
    update: updateMutation,
    delete: deleteMutation,
  };
};

/**
 * Hook consolidé pour Produits
 * Remplace useProduits
 */
export const useProducts = () => {
  return useOrganizationData<Produit>('produits', 'produits');
};

/**
 * Hook consolidé pour Ventes
 * Remplace useVentes
 */
export const useSales = () => {
  return useOrganizationData<Vente>('ventes', 'ventes');
};

/**
 * Hook consolidé pour Frais/Dépenses
 * Remplace useFrais
 */
export const useExpenses = () => {
  return useOrganizationData<FraisGlobal>('frais_globaux', 'frais');
};
