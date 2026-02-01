import { useState, useCallback } from 'react';

interface OpenFoodFactsProduct {
  product_name?: string;
  brands?: string;
  categories?: string;
  image_url?: string;
  quantity?: string;
  nutriscore_grade?: string;
}

interface ProductInfo {
  name: string;
  brand: string | null;
  category: string | null;
  imageUrl: string | null;
  quantity: string | null;
  barcode: string;
}

interface LookupResult {
  found: boolean;
  product: ProductInfo | null;
  source: 'openfoodfacts' | 'local' | null;
}

export const useOpenFoodFacts = () => {
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const lookupBarcode = useCallback(async (barcode: string): Promise<LookupResult> => {
    setIsSearching(true);
    setError(null);

    try {
      // Nettoyer le code-barres
      const cleanBarcode = barcode.trim().replace(/\s/g, '');
      
      // Rechercher dans OpenFoodFacts
      const response = await fetch(
        `https://world.openfoodfacts.org/api/v2/product/${cleanBarcode}.json`,
        {
          headers: {
            'User-Agent': 'BilanClairPro/1.0.0',
          },
        }
      );

      if (!response.ok) {
        throw new Error('Erreur réseau');
      }

      const data = await response.json();

      if (data.status === 1 && data.product) {
        const product: OpenFoodFactsProduct = data.product;
        
        return {
          found: true,
          source: 'openfoodfacts',
          product: {
            name: product.product_name || product.brands || 'Produit sans nom',
            brand: product.brands || null,
            category: product.categories?.split(',')[0]?.trim() || null,
            imageUrl: product.image_url || null,
            quantity: product.quantity || null,
            barcode: cleanBarcode,
          },
        };
      }

      // Produit non trouvé dans OpenFoodFacts
      return {
        found: false,
        source: null,
        product: null,
      };
    } catch (err) {
      console.error('[OpenFoodFacts] Lookup error:', err);
      setError('Erreur lors de la recherche. Vérifiez votre connexion.');
      return {
        found: false,
        source: null,
        product: null,
      };
    } finally {
      setIsSearching(false);
    }
  }, []);

  return {
    lookupBarcode,
    isSearching,
    error,
    clearError: () => setError(null),
  };
};
