import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';
import { SubscriptionStatus, AccessCode, SubscriptionPlan } from '@/types/subscription';

export function useSubscription() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  // Get current user subscription status
  const { data: subscription, isLoading: isLoadingSubscription } = useQuery({
    queryKey: ['subscription', user?.id],
    queryFn: async (): Promise<SubscriptionStatus> => {
      if (!user?.id) {
        return { has_subscription: false, plan: 'free' };
      }

      const { data, error } = await supabase.rpc('get_user_subscription', {
        _user_id: user.id,
      });

      if (error) {
        console.error('Error fetching subscription:', error);
        return { has_subscription: false, plan: 'free' as const };
      }

      // Parse the JSON response
      const result = data as unknown as SubscriptionStatus;
      return result;
    },
    enabled: !!user?.id,
    staleTime: 1000 * 60 * 5, // 5 minutes
  });

  // Validate and use an access code
  const validateCode = useMutation({
    mutationFn: async (code: string) => {
      if (!user?.id) throw new Error('Non connecté');

      const { data, error } = await supabase.rpc('validate_access_code', {
        _code: code.toUpperCase().trim(),
        _user_id: user.id,
      });

      if (error) throw error;
      
      const result = data as { success: boolean; error?: string; plan?: string; expires_at?: string };
      
      if (!result.success) {
        throw new Error(result.error || 'Code invalide');
      }

      return result;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['subscription'] });
      toast.success(`Abonnement ${data.plan?.toUpperCase()} activé avec succès !`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  // Get all access codes (for admin/owner)
  const { data: accessCodes, isLoading: isLoadingCodes } = useQuery({
    queryKey: ['access-codes', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('access_codes')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return data as AccessCode[];
    },
    enabled: !!user?.id,
  });

  // Generate a new access code (for owner)
  const generateCode = useMutation({
    mutationFn: async ({ plan, duration }: { plan: SubscriptionPlan; duration: number }) => {
      if (!user?.id) throw new Error('Non connecté');

      const { data, error } = await supabase.rpc('generate_access_code', {
        _plan: plan as 'free' | 'pro' | 'premium',
        _duration_months: duration,
        _created_by: user.id,
      });

      if (error) throw error;
      
      const result = data as { success: boolean; code?: string; error?: string };
      
      if (!result.success) {
        throw new Error(result.error || 'Erreur de génération');
      }

      return result;
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['access-codes'] });
      toast.success(`Code généré : ${data.code}`);
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const isPro = subscription?.plan === 'pro' || subscription?.plan === 'premium';
  const isPremium = subscription?.plan === 'premium';
  const isExpiringSoon = subscription?.expiring_soon === true;
  const daysRemaining = subscription?.days_remaining;

  return {
    subscription,
    isLoadingSubscription,
    validateCode,
    accessCodes,
    isLoadingCodes,
    generateCode,
    isPro,
    isPremium,
    isExpiringSoon,
    daysRemaining,
  };
}
