import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { useOrganization } from '@/hooks/useOrganization';
import { toast } from 'sonner';

// VAPID public key from environment
const VAPID_PUBLIC_KEY = import.meta.env.VITE_VAPID_PUBLIC_KEY;

export const usePushNotifications = () => {
  const { user } = useAuth();
  const { organization } = useOrganization();
  const [isSupported, setIsSupported] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [permission, setPermission] = useState<NotificationPermission>('default');

  // Check if push notifications are supported
  useEffect(() => {
    const supported = 'serviceWorker' in navigator && 'PushManager' in window;
    setIsSupported(supported);
    
    if (supported) {
      setPermission(Notification.permission);
    }
    
    setIsLoading(false);
  }, []);

  // Check existing subscription
  useEffect(() => {
    const checkSubscription = async () => {
      if (!isSupported || !user) return;

      try {
        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.getSubscription();
        setIsSubscribed(!!subscription);
      } catch (error) {
        console.error('Error checking subscription:', error);
      }
    };

    checkSubscription();
  }, [isSupported, user]);

  const urlBase64ToUint8Array = (base64String: string): Uint8Array => {
    const padding = '='.repeat((4 - base64String.length % 4) % 4);
    const base64 = (base64String + padding)
      .replace(/-/g, '+')
      .replace(/_/g, '/');
    
    const rawData = window.atob(base64);
    const outputArray = new Uint8Array(rawData.length);
    
    for (let i = 0; i < rawData.length; ++i) {
      outputArray[i] = rawData.charCodeAt(i);
    }
    return outputArray;
  };

  const subscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported || !user) {
      toast.error('Les notifications push ne sont pas supportées');
      return false;
    }

    try {
      // Request permission
      const result = await Notification.requestPermission();
      setPermission(result);

      if (result !== 'granted') {
        toast.error('Permission de notification refusée');
        return false;
      }

      // Get service worker registration
      const registration = await navigator.serviceWorker.ready;

      // Check if VAPID key is available
      if (!VAPID_PUBLIC_KEY) {
        console.error('VAPID public key not configured');
        toast.error('Configuration des notifications incomplète');
        return false;
      }

      // Subscribe to push
      const applicationServerKey = urlBase64ToUint8Array(VAPID_PUBLIC_KEY);
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: applicationServerKey as BufferSource,
      });

      const subscriptionJson = subscription.toJSON();

      // Save subscription to database
      const { error } = await supabase.from('push_subscriptions').upsert({
        user_id: user.id,
        organization_id: organization?.id || null,
        endpoint: subscriptionJson.endpoint!,
        p256dh: subscriptionJson.keys!.p256dh,
        auth: subscriptionJson.keys!.auth,
      }, {
        onConflict: 'user_id,endpoint',
      });

      if (error) {
        console.error('Error saving subscription:', error);
        throw error;
      }

      setIsSubscribed(true);
      toast.success('Notifications activées !');
      return true;

    } catch (error) {
      console.error('Error subscribing to push:', error);
      toast.error('Erreur lors de l\'activation des notifications');
      return false;
    }
  }, [isSupported, user, organization?.id]);

  const unsubscribe = useCallback(async (): Promise<boolean> => {
    if (!isSupported || !user) return false;

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        await subscription.unsubscribe();

        // Remove from database
        await supabase
          .from('push_subscriptions')
          .delete()
          .eq('user_id', user.id)
          .eq('endpoint', subscription.endpoint);
      }

      setIsSubscribed(false);
      toast.success('Notifications désactivées');
      return true;

    } catch (error) {
      console.error('Error unsubscribing:', error);
      toast.error('Erreur lors de la désactivation');
      return false;
    }
  }, [isSupported, user]);

  // Send a test notification
  const sendTestNotification = useCallback(async () => {
    if (!user) return;

    try {
      const { error } = await supabase.functions.invoke('send-push-notification', {
        body: {
          user_id: user.id,
          type: 'custom',
          title: '🔔 Test de notification',
          body: 'Les notifications fonctionnent correctement !',
          url: '/parametres',
        },
      });

      if (error) throw error;
      toast.success('Notification de test envoyée');
    } catch (error) {
      console.error('Error sending test notification:', error);
      toast.error('Erreur lors de l\'envoi');
    }
  }, [user]);

  return {
    isSupported,
    isSubscribed,
    isLoading,
    permission,
    subscribe,
    unsubscribe,
    sendTestNotification,
  };
};

// Utility function to send stock alerts
export const sendStockAlert = async (
  productName: string,
  currentStock: number,
  organizationId?: string
) => {
  try {
    await supabase.functions.invoke('send-push-notification', {
      body: {
        organization_id: organizationId,
        type: 'low_stock',
        title: '⚠️ Stock bas',
        body: `${productName} n'a plus que ${currentStock} unité(s) en stock`,
        url: '/produits',
        data: { productName, currentStock },
      },
    });
  } catch (error) {
    console.error('Error sending stock alert:', error);
  }
};

// Utility function to send important sale notification
export const sendSaleNotification = async (
  productName: string,
  amount: number,
  profit: number,
  organizationId?: string
) => {
  try {
    await supabase.functions.invoke('send-push-notification', {
      body: {
        organization_id: organizationId,
        type: 'important_sale',
        title: '💰 Vente enregistrée',
        body: `${productName} - CA: ${amount.toFixed(0)} FCFA, Bénéfice: ${profit.toFixed(0)} FCFA`,
        url: '/ventes',
        data: { productName, amount, profit },
      },
    });
  } catch (error) {
    console.error('Error sending sale notification:', error);
  }
};
