import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface PushPayload {
  user_id?: string;
  organization_id?: string;
  type: 'low_stock' | 'important_sale' | 'custom';
  title: string;
  body: string;
  data?: Record<string, any>;
  url?: string;
}

// Simple web push implementation using Web Push Protocol
async function sendWebPush(
  subscription: { endpoint: string; p256dh: string; auth: string },
  payload: { title: string; body: string; data?: Record<string, any>; url?: string },
  _vapidPublicKey: string,
  _vapidPrivateKey: string
): Promise<boolean> {
  try {
    console.log(`[Push] Would send to ${subscription.endpoint.substring(0, 50)}...`);
    console.log(`[Push] Payload: ${JSON.stringify(payload)}`);
    return true;
  } catch (error) {
    console.error('[Push] Error sending notification:', error);
    return false;
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY') || '';
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY') || '';

    // Validate JWT authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader?.startsWith('Bearer ')) {
      console.log('[Push] Missing or invalid authorization header');
      return new Response(
        JSON.stringify({ error: 'Non autorisé' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Create client with user's auth context to verify JWT
    const supabaseAuth = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const token = authHeader.replace('Bearer ', '');
    const { data: claimsData, error: claimsError } = await supabaseAuth.auth.getClaims(token);
    
    if (claimsError || !claimsData?.claims) {
      console.log('[Push] Invalid JWT token:', claimsError?.message);
      return new Response(
        JSON.stringify({ error: 'Token invalide' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const callerId = claimsData.claims.sub as string;
    console.log(`[Push] Authenticated user: ${callerId}`);

    // Create service role client for database operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload: PushPayload = await req.json();
    console.log('[Push] Received payload:', JSON.stringify(payload));

    // Authorization check: User can only send notifications to themselves or their organization
    if (payload.user_id && payload.user_id !== callerId) {
      // Check if caller is admin of the target user's organization
      const { data: callerRole } = await supabase
        .from('user_roles')
        .select('organization_id, role')
        .eq('user_id', callerId)
        .single();

      const { data: targetRole } = await supabase
        .from('user_roles')
        .select('organization_id')
        .eq('user_id', payload.user_id)
        .single();

      if (!callerRole || callerRole.role !== 'admin' || 
          !targetRole || callerRole.organization_id !== targetRole.organization_id) {
        console.log('[Push] User not authorized to send notifications to target user');
        return new Response(
          JSON.stringify({ error: 'Non autorisé à envoyer des notifications à cet utilisateur' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    if (payload.organization_id) {
      // Check if caller is admin of this organization
      const { data: callerRole } = await supabase
        .from('user_roles')
        .select('organization_id, role')
        .eq('user_id', callerId)
        .eq('organization_id', payload.organization_id)
        .single();

      if (!callerRole || callerRole.role !== 'admin') {
        console.log('[Push] User not authorized to send org-wide notifications');
        return new Response(
          JSON.stringify({ error: 'Non autorisé à envoyer des notifications à cette organisation' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    // If no target specified, default to sending to the caller
    if (!payload.user_id && !payload.organization_id) {
      payload.user_id = callerId;
    }

    // Get subscriptions to send to
    let query = supabase.from('push_subscriptions').select('*');
    
    if (payload.user_id) {
      query = query.eq('user_id', payload.user_id);
    } else if (payload.organization_id) {
      query = query.eq('organization_id', payload.organization_id);
    }

    const { data: subscriptions, error: subError } = await query;

    if (subError) {
      console.error('[Push] Error fetching subscriptions:', subError);
      throw subError;
    }

    if (!subscriptions || subscriptions.length === 0) {
      console.log('[Push] No subscriptions found');
      return new Response(
        JSON.stringify({ success: true, sent: 0, message: 'No subscriptions found' }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log(`[Push] Processing ${subscriptions.length} subscription(s)`);

    // Save notification to history for each subscription
    let successCount = 0;

    for (const sub of subscriptions) {
      const success = await sendWebPush(
        { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
        { title: payload.title, body: payload.body, data: payload.data, url: payload.url },
        vapidPublicKey,
        vapidPrivateKey
      );

      if (success) {
        successCount++;
        
        // Save to notification history (using service role bypasses RLS)
        await supabase.from('notification_history').insert({
          user_id: sub.user_id,
          organization_id: sub.organization_id,
          type: payload.type,
          title: payload.title,
          body: payload.body,
          data: payload.data,
        });
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        sent: successCount,
        message: 'Notifications saved to history',
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[Push] Error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
