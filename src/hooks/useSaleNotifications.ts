import { supabase } from '@/integrations/supabase/client';
import { formatMoney } from '@/utils/formatters';

// Helper pour créer une notification de vente importante
export async function createSaleNotification(
  userId: string,
  productName: string,
  quantity: number,
  revenue: number,
  profit: number,
  organizationId?: string
) {
  // Seuil pour une vente "importante" (ex: plus de 10000 FCFA de CA)
  const IMPORTANT_SALE_THRESHOLD = 10000;
  
  if (revenue < IMPORTANT_SALE_THRESHOLD) {
    return; // Ne pas créer de notification pour les petites ventes
  }

  try {
    await supabase.from('notification_history').insert({
      user_id: userId,
      organization_id: organizationId || null,
      type: 'important_sale',
      title: `💰 Vente importante: ${productName}`,
      body: `Vente de ${quantity} x ${productName} - CA: ${formatMoney(revenue)}, Bénéfice: ${formatMoney(profit)}`,
      data: {
        product_name: productName,
        quantity,
        revenue,
        profit,
      },
    });
  } catch (error) {
    console.error('Error creating sale notification:', error);
  }
}

// Helper pour créer une notification de paiement approuvé
export async function createPaymentApprovedNotification(
  userId: string,
  plan: string,
  code: string,
  durationMonths: number
) {
  try {
    await supabase.from('notification_history').insert({
      user_id: userId,
      type: 'payment_approved',
      title: '✅ Paiement validé !',
      body: `Votre paiement pour le plan ${plan.toUpperCase()} (${durationMonths} mois) a été validé. Votre code: ${code}`,
      data: {
        plan,
        code,
        duration_months: durationMonths,
      },
    });
  } catch (error) {
    console.error('Error creating payment approved notification:', error);
  }
}

// Helper pour créer une notification de paiement rejeté
export async function createPaymentRejectedNotification(
  userId: string,
  reason: string
) {
  try {
    await supabase.from('notification_history').insert({
      user_id: userId,
      type: 'payment_rejected',
      title: '❌ Paiement refusé',
      body: `Votre demande de paiement a été refusée. Raison: ${reason}`,
      data: {
        reason,
      },
    });
  } catch (error) {
    console.error('Error creating payment rejected notification:', error);
  }
}

// Helper pour créer une notification d'expiration d'abonnement
export async function createSubscriptionExpiringNotification(
  userId: string,
  daysRemaining: number,
  plan: string
) {
  try {
    await supabase.from('notification_history').insert({
      user_id: userId,
      type: 'subscription_expiring',
      title: '⏰ Abonnement bientôt expiré',
      body: `Votre abonnement ${plan.toUpperCase()} expire dans ${daysRemaining} jour(s). Renouvelez pour continuer à profiter de toutes les fonctionnalités.`,
      data: {
        days_remaining: daysRemaining,
        plan,
      },
    });
  } catch (error) {
    console.error('Error creating subscription expiring notification:', error);
  }
}
