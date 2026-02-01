import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotifyPayload {
  organization_id: string;
  employee_id: string;
  employee_name: string;
  is_first_login: boolean;
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Create service role client for database operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const payload: NotifyPayload = await req.json();
    console.log('[NotifyEmployeeLogin] Received payload:', JSON.stringify(payload));

    const { organization_id, employee_id, employee_name, is_first_login } = payload;

    if (!organization_id || !employee_id || !employee_name) {
      return new Response(
        JSON.stringify({ error: 'Paramètres manquants' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Récupérer l'admin de l'organisation
    const { data: org, error: orgError } = await supabase
      .from('organizations')
      .select('admin_user_id, name')
      .eq('id', organization_id)
      .single();

    if (orgError || !org) {
      console.error('[NotifyEmployeeLogin] Organization not found:', orgError);
      return new Response(
        JSON.stringify({ error: 'Organisation non trouvée' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const adminUserId = org.admin_user_id;
    const orgName = org.name;

    // Créer la notification dans l'historique
    const title = is_first_login 
      ? `🎉 Première connexion: ${employee_name}`
      : `👤 Connexion employé: ${employee_name}`;
    
    const body = is_first_login
      ? `${employee_name} s'est connecté pour la première fois à ${orgName}.`
      : `${employee_name} vient de se connecter à ${orgName}.`;

    // Sauvegarder dans notification_history pour l'admin
    const { error: historyError } = await supabase
      .from('notification_history')
      .insert({
        user_id: adminUserId,
        organization_id: organization_id,
        type: 'employee_login',
        title: title,
        body: body,
        data: {
          employee_id,
          employee_name,
          is_first_login,
          login_time: new Date().toISOString()
        }
      });

    if (historyError) {
      console.error('[NotifyEmployeeLogin] Error saving notification:', historyError);
    } else {
      console.log(`[NotifyEmployeeLogin] Notification saved for admin ${adminUserId}`);
    }

    // Essayer d'envoyer une notification push si des souscriptions existent
    const { data: subscriptions } = await supabase
      .from('push_subscriptions')
      .select('*')
      .eq('user_id', adminUserId);

    if (subscriptions && subscriptions.length > 0) {
      console.log(`[NotifyEmployeeLogin] Found ${subscriptions.length} push subscription(s) for admin`);
      // Les notifications push réelles seraient envoyées ici avec Web Push
    }

    return new Response(
      JSON.stringify({
        success: true,
        notified_admin: adminUserId,
        is_first_login
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    console.error('[NotifyEmployeeLogin] Error:', errorMessage);
    return new Response(
      JSON.stringify({ error: errorMessage }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
