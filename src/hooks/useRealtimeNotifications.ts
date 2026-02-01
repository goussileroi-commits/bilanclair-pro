import { useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';

export interface RealtimeNotification {
  type: 'product' | 'sale' | 'expense' | 'stock' | 'admin';
  action: 'insert' | 'update' | 'delete';
  message: string;
  data?: any;
  timestamp: string;
}

export function useRealtimeNotifications(
  onNotification?: (notification: RealtimeNotification) => void
) {
  const handleNotification = useCallback((notification: RealtimeNotification) => {
    // Émettre une notification audio/visuelle
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification('BilanClair Pro', {
        body: notification.message,
        icon: '/pwa-icons/icon-192.png',
      });
    }

    onNotification?.(notification);
  }, [onNotification]);

  useEffect(() => {
    // Écouter les changements en temps réel
    const productSubscription = supabase
      .channel('products-realtime')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'produits' },
        (payload: any) => {
          handleNotification({
            type: 'product',
            action: payload.eventType,
            message: `Produit ${payload.eventType === 'DELETE' ? 'supprimé' : payload.eventType === 'INSERT' ? 'créé' : 'modifié'}`,
            data: payload.new || payload.old,
            timestamp: new Date().toISOString(),
          });
        }
      )
      .subscribe();

    const saleSubscription = supabase
      .channel('sales-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'ventes' },
        (payload: any) => {
          handleNotification({
            type: 'sale',
            action: 'insert',
            message: `Nouvelle vente enregistrée - ${payload.new?.quantity} unité(s)`,
            data: payload.new,
            timestamp: new Date().toISOString(),
          });
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(productSubscription);
      supabase.removeChannel(saleSubscription);
    };
  }, [handleNotification]);
}
