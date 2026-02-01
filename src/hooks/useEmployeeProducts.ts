import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { Produit } from '@/types';

export const useEmployeeProducts = () => {
  const { employeeSession, sessionToken } = useEmployeeSession();
  const queryClient = useQueryClient();

  const { data: produits = [], isLoading, error } = useQuery({
    queryKey: ['employee-products', employeeSession?.organizationId],
    queryFn: async () => {
      if (!sessionToken) return [];
      
      // Use RPC function to bypass RLS - validates session server-side
      const { data, error } = await supabase.rpc('get_organization_products', {
        _session_token: sessionToken
      });
      
      if (error) throw error;
      
      // Map to Produit type
      return (data || []).map((p: any) => ({
        id: p.id,
        nom_produit: p.nom_produit,
        quantite_achetee: p.quantite_achetee,
        prix_achat_unitaire: Number(p.prix_achat_unitaire),
        frais_lot: Number(p.frais_lot),
        cout_unitaire_reel: Number(p.cout_unitaire_reel),
        prix_vente_prevu: Number(p.prix_vente_prevu),
        date_creation: p.date_creation,
        a_des_ventes: p.a_des_ventes,
        organization_id: p.organization_id,
        category_id: p.category_id || null,
        barcode: p.barcode || null,
        user_id: '', // Not needed for employee view
        updated_at: '',
      })) as Produit[];
    },
    enabled: !!sessionToken && !!employeeSession?.organizationId,
  });

  // Subscribe to realtime updates for products
  useEffect(() => {
    if (!employeeSession?.organizationId) return;

    const channel = supabase
      .channel('employee-products-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'produits',
          filter: `organization_id=eq.${employeeSession.organizationId}`,
        },
        () => {
          // Invalidate and refetch products when changes occur
          queryClient.invalidateQueries({ queryKey: ['employee-products'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeSession?.organizationId, queryClient]);

  return {
    produits,
    isLoading,
    error,
  };
};
