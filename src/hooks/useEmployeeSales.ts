import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';
import { Vente } from '@/types';
import { toast } from 'sonner';
import { logError } from '@/lib/logger';

export const useEmployeeSales = () => {
  const { employeeSession, sessionToken } = useEmployeeSession();
  const queryClient = useQueryClient();

  const { data: ventes = [], isLoading, error } = useQuery({
    queryKey: ['employee-sales', employeeSession?.organizationId],
    queryFn: async () => {
      if (!sessionToken) return [];
      
      // Use RPC function to bypass RLS - validates session server-side
      const { data, error } = await supabase.rpc('get_organization_sales', {
        _session_token: sessionToken
      });
      
      if (error) throw error;
      
      // Map to Vente type
      return (data || []).map((v: any) => ({
        id: v.id,
        nom_produit: v.nom_produit,
        produit_id: v.produit_id,
        quantite_vendue: v.quantite_vendue,
        prix_vente_unitaire: Number(v.prix_vente_unitaire),
        cout_unitaire_reel: Number(v.cout_unitaire_reel),
        chiffre_affaires: Number(v.chiffre_affaires),
        benefice_ligne: Number(v.benefice_ligne),
        date: v.date,
        heure: v.heure,
        employee_id: v.employee_id,
        employee_name: v.employee_name,
        organization_id: v.organization_id,
        created_at: v.created_at,
        user_id: '', // Not needed for employee view
      })) as (Vente & { employee_name?: string | null })[];
    },
    enabled: !!sessionToken && !!employeeSession?.organizationId,
  });

  // Subscribe to realtime updates for sales
  useEffect(() => {
    if (!employeeSession?.organizationId) return;

    const channel = supabase
      .channel('employee-sales-realtime')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ventes',
          filter: `organization_id=eq.${employeeSession.organizationId}`,
        },
        () => {
          // Invalidate and refetch sales when changes occur
          queryClient.invalidateQueries({ queryKey: ['employee-sales'] });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [employeeSession?.organizationId, queryClient]);

  const createVente = useMutation({
    mutationFn: async (vente: Omit<Vente, 'id' | 'user_id' | 'created_at'>) => {
      if (!sessionToken) throw new Error('Non authentifié');
      
      // Use RPC function to create sale - validates session server-side
      const { data, error } = await supabase.rpc('create_employee_sale', {
        _session_token: sessionToken,
        _produit_id: vente.produit_id || null,
        _nom_produit: vente.nom_produit,
        _quantite_vendue: vente.quantite_vendue,
        _prix_vente_unitaire: vente.prix_vente_unitaire,
        _cout_unitaire_reel: vente.cout_unitaire_reel,
        _chiffre_affaires: vente.chiffre_affaires,
        _benefice_ligne: vente.benefice_ligne,
      });
      
      if (error) throw error;
      
      const result = data as { success?: boolean; error?: string; sale_id?: string };
      if (result.error) {
        throw new Error(result.error);
      }
      
      return result;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['employee-sales'] });
      queryClient.invalidateQueries({ queryKey: ['employee-products'] });
      toast.success('Vente enregistrée avec succès');
    },
    onError: (error) => {
      toast.error('Erreur lors de l\'enregistrement de la vente');
      logError('useEmployeeSales.createVente', error);
    },
  });

  return {
    ventes,
    isLoading,
    error,
    createVente,
  };
};
