import { useState, useCallback, useMemo } from 'react';
import { useProducts } from './useProducts';
import { useSales } from './useVentes';
import { useExpenses } from './useFrais';

export interface SearchResult {
  id: string;
  type: 'product' | 'sale' | 'expense';
  title: string;
  description?: string;
  date?: string;
  amount?: number;
  icon: string;
}

export function useGlobalSearch() {
  const [query, setQuery] = useState('');
  const { products } = useProducts();
  const { sales } = useSales();
  const { expenses } = useExpenses();

  const results = useMemo(() => {
    if (!query.trim()) return [];

    const lowerQuery = query.toLowerCase();

    // Rechercher dans les produits
    const productResults = products
      .filter(p => 
        p.nom?.toLowerCase().includes(lowerQuery) ||
        p.categorie?.toLowerCase().includes(lowerQuery) ||
        p.description?.toLowerCase().includes(lowerQuery)
      )
      .map(p => ({
        id: p.id,
        type: 'product' as const,
        title: p.nom,
        description: p.categorie,
        amount: p.prix,
        icon: '📦',
      }));

    // Rechercher dans les ventes
    const saleResults = sales
      .filter(s => 
        s.produit_id?.toLowerCase().includes(lowerQuery) ||
        s.notes?.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 5)
      .map(s => ({
        id: s.id,
        type: 'sale' as const,
        title: `Vente - ${s.quantity} unité(s)`,
        description: new Date(s.created_at).toLocaleDateString('fr-FR'),
        date: s.created_at,
        amount: s.total_amount,
        icon: '💰',
      }));

    // Rechercher dans les dépenses
    const expenseResults = expenses
      .filter(e => 
        e.description?.toLowerCase().includes(lowerQuery) ||
        e.categorie?.toLowerCase().includes(lowerQuery)
      )
      .slice(0, 5)
      .map(e => ({
        id: e.id,
        type: 'expense' as const,
        title: e.description,
        description: e.categorie,
        date: e.date,
        amount: e.montant,
        icon: '📊',
      }));

    return [...productResults, ...saleResults, ...expenseResults].slice(0, 10);
  }, [query, products, sales, expenses]);

  const clearSearch = useCallback(() => {
    setQuery('');
  }, []);

  return {
    query,
    setQuery,
    results,
    clearSearch,
    hasResults: results.length > 0,
  };
}
