import { useState, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Produit } from '@/types';
import { useOrganization } from '@/hooks/useOrganization';
import { useEmployeeSession } from '@/contexts/EmployeeSessionContext';

interface BarcodeLookupResult {
  found: boolean;
  product: Produit | null;
}

export const useBarcodeLookup = (localProducts: Produit[]) => {
  const [isSearching, setIsSearching] = useState(false);
  const { organization } = useOrganization();
  const { employeeSession, isEmployeeLoggedIn } = useEmployeeSession();

  const lookupBarcode = useCallback(async (barcode: string): Promise<BarcodeLookupResult> => {
    if (!barcode) {
      return { found: false, product: null };
    }

    setIsSearching(true);

    try {
      // First, search locally in loaded products
      const localMatch = localProducts.find(
        (p) => p.barcode?.toLowerCase() === barcode.toLowerCase()
      );

      if (localMatch) {
        return { found: true, product: localMatch };
      }

      // If not found locally, try RPC function
      const orgId = isEmployeeLoggedIn ? employeeSession?.organizationId : organization?.id;
      
      const { data, error } = await supabase.rpc('get_product_by_barcode', {
        _barcode: barcode,
        _org_id: orgId || null,
      });

      if (error) {
        console.error('Barcode lookup error:', error);
        return { found: false, product: null };
      }

      if (data && data.length > 0) {
        const p = data[0];
        // Map to Produit type
        const product: Produit = {
          id: p.id,
          user_id: '',
          nom_produit: p.nom_produit,
          prix_achat_unitaire: 0,
          frais_lot: 0,
          quantite_achetee: p.quantite_achetee,
          cout_unitaire_reel: Number(p.cout_unitaire_reel),
          prix_vente_prevu: Number(p.prix_vente_prevu),
          a_des_ventes: false,
          date_creation: '',
          updated_at: '',
          category_id: p.category_id,
          barcode: p.barcode,
        };
        return { found: true, product };
      }

      return { found: false, product: null };
    } finally {
      setIsSearching(false);
    }
  }, [localProducts, organization?.id, employeeSession?.organizationId, isEmployeeLoggedIn]);

  return {
    lookupBarcode,
    isSearching,
  };
};
