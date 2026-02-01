import { useMemo } from 'react';
import { Produit, Vente } from '@/types';

export interface StockInfo {
  produit_id: string;
  nom_produit: string;
  quantite_achetee: number;
  quantite_vendue: number;
  stock_restant: number;
}

export const useStock = (produits?: Produit[] | null, ventes?: Vente[] | null) => {
  const stockMap = useMemo(() => {
    const map = new Map<string, StockInfo>();
    
    // Sécurité : retourner une map vide si pas de données
    if (!produits || !Array.isArray(produits)) {
      return map;
    }
    
    // Initialiser avec tous les produits
    produits.forEach(p => {
      map.set(p.id, {
        produit_id: p.id,
        nom_produit: p.nom_produit,
        quantite_achetee: p.quantite_achetee,
        quantite_vendue: 0,
        stock_restant: p.quantite_achetee,
      });
    });
    
    // Calculer les quantités vendues
    if (ventes && Array.isArray(ventes)) {
      ventes.forEach(v => {
        if (v.produit_id && map.has(v.produit_id)) {
          const stock = map.get(v.produit_id)!;
          stock.quantite_vendue += v.quantite_vendue;
          stock.stock_restant = stock.quantite_achetee - stock.quantite_vendue;
        }
      });
    }
    
    return map;
  }, [produits, ventes]);

  const getStock = (produitId: string): StockInfo | undefined => {
    return stockMap.get(produitId);
  };

  const getStockRestant = (produitId: string): number => {
    return stockMap.get(produitId)?.stock_restant ?? 0;
  };

  const hasEnoughStock = (produitId: string, quantite: number): boolean => {
    const stock = stockMap.get(produitId);
    if (!stock) return false;
    return stock.stock_restant >= quantite;
  };

  return {
    stockMap,
    getStock,
    getStockRestant,
    hasEnoughStock,
  };
};
