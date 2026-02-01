import { useMemo, useEffect } from 'react';
import { useProduits } from './useProduits';
import { useOrganization } from './useOrganization';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { parseISO, differenceInDays, isAfter, isBefore, addDays } from 'date-fns';

export interface ExpiringProduct {
  id: string;
  nom_produit: string;
  expirationDate: Date;
  quantite: number;
  daysUntilExpiration: number;
  status: 'expired' | 'critical' | 'warning' | 'soon' | 'ok';
}

export interface ExpirationStats {
  expired: number;
  critical: number; // 0-7 days
  warning: number; // 8-30 days
  soon: number; // 31-90 days
  ok: number;
}

const getExpirationStatus = (days: number): ExpiringProduct['status'] => {
  if (days < 0) return 'expired';
  if (days <= 7) return 'critical';
  if (days <= 30) return 'warning';
  if (days <= 90) return 'soon';
  return 'ok';
};

export function useExpirationAlerts() {
  const { user } = useAuth();
  const { produits } = useProduits();
  const { organization } = useOrganization();
  
  const isPharmacy = organization?.business_type === 'pharmacie';
  
  // Filter products with expiration dates
  const expiringProducts = useMemo(() => {
    if (!isPharmacy) return [];
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    return produits
      .filter(p => p.expiration_date)
      .map(p => {
        const expirationDate = parseISO(p.expiration_date!);
        const daysUntilExpiration = differenceInDays(expirationDate, today);
        
        return {
          id: p.id,
          nom_produit: p.nom_produit,
          expirationDate,
          quantite: p.quantite_achetee,
          daysUntilExpiration,
          status: getExpirationStatus(daysUntilExpiration),
        } as ExpiringProduct;
      })
      .sort((a, b) => a.daysUntilExpiration - b.daysUntilExpiration);
  }, [produits, isPharmacy]);
  
  // Stats
  const stats = useMemo((): ExpirationStats => {
    return {
      expired: expiringProducts.filter(p => p.status === 'expired').length,
      critical: expiringProducts.filter(p => p.status === 'critical').length,
      warning: expiringProducts.filter(p => p.status === 'warning').length,
      soon: expiringProducts.filter(p => p.status === 'soon').length,
      ok: expiringProducts.filter(p => p.status === 'ok').length,
    };
  }, [expiringProducts]);
  
  // Urgent products (expired or expiring within 30 days)
  const urgentProducts = useMemo(() => {
    return expiringProducts.filter(p => 
      p.status === 'expired' || p.status === 'critical' || p.status === 'warning'
    );
  }, [expiringProducts]);
  
  // Products expiring within 7 days (most critical)
  const criticalProducts = useMemo(() => {
    return expiringProducts.filter(p => 
      p.status === 'expired' || p.status === 'critical'
    );
  }, [expiringProducts]);
  
  // Already expired products
  const expiredProducts = useMemo(() => {
    return expiringProducts.filter(p => p.status === 'expired');
  }, [expiringProducts]);
  
  // Create notifications for expiring products
  useEffect(() => {
    if (!isPharmacy || !user?.id || criticalProducts.length === 0) return;
    
    const createExpirationNotification = async () => {
      const expiredCount = expiredProducts.length;
      const criticalCount = criticalProducts.length - expiredCount;
      
      if (expiredCount === 0 && criticalCount === 0) return;
      
      // Check if we already created a notification today
      const today = new Date().toISOString().split('T')[0];
      const { data: existingNotif } = await supabase
        .from('notification_history')
        .select('id')
        .eq('user_id', user.id)
        .eq('type', 'medication_expiration')
        .gte('sent_at', `${today}T00:00:00`)
        .limit(1);
      
      if (existingNotif && existingNotif.length > 0) return;
      
      // Create notification
      let title = '';
      let body = '';
      
      if (expiredCount > 0 && criticalCount > 0) {
        title = '⚠️ Alertes d\'expiration';
        body = `${expiredCount} médicament(s) expiré(s) et ${criticalCount} expire(nt) dans les 7 prochains jours.`;
      } else if (expiredCount > 0) {
        title = '🚨 Médicaments expirés';
        body = `${expiredCount} médicament(s) ont expiré. Action immédiate requise.`;
      } else {
        title = '⏰ Médicaments bientôt expirés';
        body = `${criticalCount} médicament(s) expire(nt) dans les 7 prochains jours.`;
      }
      
      await supabase.from('notification_history').insert({
        user_id: user.id,
        organization_id: organization?.id || null,
        type: 'medication_expiration',
        title,
        body,
        data: {
          expired_count: expiredCount,
          critical_count: criticalCount,
          products: criticalProducts.slice(0, 5).map(p => ({
            id: p.id,
            name: p.nom_produit,
            days: p.daysUntilExpiration,
          })),
        },
      });
    };
    
    createExpirationNotification();
  }, [criticalProducts, expiredProducts, user?.id, organization?.id, isPharmacy]);
  
  return {
    isPharmacy,
    expiringProducts,
    urgentProducts,
    criticalProducts,
    expiredProducts,
    stats,
    hasAlerts: urgentProducts.length > 0,
    hasCriticalAlerts: criticalProducts.length > 0,
  };
}
