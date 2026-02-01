import { useEffect, useRef } from 'react';
import { Produit, Vente } from '@/types';
import { useStock } from './useStock';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from './useOrganization';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

const LOW_STOCK_THRESHOLD = 5;
const ALERT_COOLDOWN_MS = 60000; // 1 minute entre les alertes pour le même produit

interface AlertedProduct {
  produitId: string;
  lastAlertTime: number;
}

export const useStockAlerts = (produits: Produit[], ventes: Vente[]) => {
  const { stockMap } = useStock(produits, ventes);
  const { user } = useAuth();
  const { organization } = useOrganization();
  const alertedProducts = useRef<AlertedProduct[]>([]);
  const hasShownInitialAlerts = useRef(false);

  useEffect(() => {
    if (produits.length === 0 || !user) return;

    const now = Date.now();
    const lowStockProducts: { produitId: string; nom: string; stock: number }[] = [];

    stockMap.forEach((stock, produitId) => {
      if (stock.stock_restant <= LOW_STOCK_THRESHOLD && stock.stock_restant > 0) {
        // Vérifier si on a déjà alerté récemment pour ce produit
        const existingAlert = alertedProducts.current.find(a => a.produitId === produitId);
        
        if (!existingAlert || (now - existingAlert.lastAlertTime) > ALERT_COOLDOWN_MS) {
          lowStockProducts.push({
            produitId,
            nom: stock.nom_produit,
            stock: stock.stock_restant,
          });

          // Mettre à jour ou ajouter l'alerte
          if (existingAlert) {
            existingAlert.lastAlertTime = now;
          } else {
            alertedProducts.current.push({ produitId, lastAlertTime: now });
          }
        }
      }
    });

    // Afficher les notifications toast et créer des notifications in-app
    if (lowStockProducts.length > 0 && !hasShownInitialAlerts.current) {
      lowStockProducts.forEach(async (product) => {
        // Toast notification
        toast.warning(`⚠️ Stock faible: ${product.nom}`, {
          description: `Seulement ${product.stock} unité${product.stock > 1 ? 's' : ''} restante${product.stock > 1 ? 's' : ''}`,
          duration: 5000,
        });

        // Créer notification in-app
        try {
          await supabase.from('notification_history').insert({
            user_id: user.id,
            organization_id: organization?.id || null,
            type: 'stock_alert',
            title: `Stock faible: ${product.nom}`,
            body: `Le produit "${product.nom}" n'a plus que ${product.stock} unité(s) en stock. Pensez à réapprovisionner.`,
            data: {
              product_id: product.produitId,
              product_name: product.nom,
              current_stock: product.stock,
            },
          });
        } catch (error) {
          console.error('Error creating stock alert notification:', error);
        }
      });
      hasShownInitialAlerts.current = true;
    }
  }, [stockMap, produits.length, user, organization?.id]);

  // Retourner les produits en stock faible
  const getLowStockProducts = () => {
    const lowStock: { produitId: string; nom: string; stockRestant: number }[] = [];
    
    stockMap.forEach((stock, produitId) => {
      if (stock.stock_restant <= LOW_STOCK_THRESHOLD && stock.stock_restant > 0) {
        lowStock.push({
          produitId,
          nom: stock.nom_produit,
          stockRestant: stock.stock_restant,
        });
      }
    });

    return lowStock;
  };

  // Retourner les produits épuisés
  const getOutOfStockProducts = () => {
    const outOfStock: { produitId: string; nom: string }[] = [];
    
    stockMap.forEach((stock, produitId) => {
      if (stock.stock_restant <= 0) {
        outOfStock.push({
          produitId,
          nom: stock.nom_produit,
        });
      }
    });

    return outOfStock;
  };

  return { getLowStockProducts, getOutOfStockProducts };
};

// Helper pour créer une notification stock manuelle
export async function createStockAlertNotification(
  userId: string,
  productName: string,
  currentStock: number,
  organizationId?: string
) {
  try {
    await supabase.from('notification_history').insert({
      user_id: userId,
      organization_id: organizationId || null,
      type: 'stock_alert',
      title: `Stock faible: ${productName}`,
      body: `Le produit "${productName}" n'a plus que ${currentStock} unité(s) en stock.`,
      data: {
        product_name: productName,
        current_stock: currentStock,
      },
    });
  } catch (error) {
    console.error('Error creating stock alert notification:', error);
  }
}
