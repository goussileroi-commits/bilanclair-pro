import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { Resend } from "https://esm.sh/resend@2.0.0";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const resend = new Resend(Deno.env.get("RESEND_API_KEY"));

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface InvitationRequest {
  invitationId: string;
  email: string;
  token: string;
  organizationName: string;
  inviterEmail: string;
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    // 1. Verify authentication
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Missing authorization header" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // 2. Get authenticated user
    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { invitationId, email, token, organizationName, inviterEmail }: InvitationRequest = await req.json();

    // 3. Validate input
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return new Response(
        JSON.stringify({ error: "Invalid email address" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (!invitationId || !token || !organizationName) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Use service role client for verification
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // 4. Verify the invitation exists and get organization admin
    const { data: invitation, error: inviteError } = await supabaseAdmin
      .from("invitations")
      .select(`
        *,
        organizations!inner(admin_user_id)
      `)
      .eq("id", invitationId)
      .eq("token", token)
      .single();

    if (inviteError || !invitation) {
      return new Response(
        JSON.stringify({ error: "Invitation not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 5. Verify user is the admin of the organization
    if (invitation.organizations.admin_user_id !== user.id) {
      return new Response(
        JSON.stringify({ error: "Forbidden: You are not the admin of this organization" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 6. Check if invitation is still pending and not expired
    if (invitation.status !== 'pending') {
      return new Response(
        JSON.stringify({ error: "Invitation already processed" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    if (new Date(invitation.expires_at) < new Date()) {
      return new Response(
        JSON.stringify({ error: "Invitation expired" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 7. Send email (now we know it's legitimate)
    const appUrl = Deno.env.get("APP_URL") || "https://bilanapple.lovable.app";
    const inviteLink = `${appUrl}/join?token=${token}`;

    const emailResponse = await resend.emails.send({
      from: "BilanApple <onboarding@resend.dev>",
      to: [email],
      subject: `Invitation à rejoindre ${organizationName} sur BilanApple`,
      html: `
        <!DOCTYPE html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>Invitation BilanApple</title>
          </head>
          <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; background-color: #f4f4f5; padding: 40px 20px;">
            <div style="max-width: 500px; margin: 0 auto; background: white; border-radius: 16px; padding: 40px; box-shadow: 0 4px 6px rgba(0,0,0,0.1);">
              <div style="text-align: center; margin-bottom: 32px;">
                <div style="display: inline-block; width: 64px; height: 64px; background: linear-gradient(135deg, #3b82f6, #1d4ed8); border-radius: 16px; line-height: 64px;">
                  <span style="color: white; font-size: 28px;">📈</span>
                </div>
                <h1 style="color: #18181b; margin-top: 16px; margin-bottom: 8px;">BilanApple</h1>
              </div>
              
              <h2 style="color: #18181b; text-align: center; margin-bottom: 16px;">
                Vous êtes invité(e) !
              </h2>
              
              <p style="color: #52525b; text-align: center; margin-bottom: 8px;">
                <strong>${inviterEmail}</strong> vous invite à rejoindre
              </p>
              <p style="color: #18181b; text-align: center; font-size: 20px; font-weight: bold; margin-bottom: 32px;">
                ${organizationName}
              </p>
              
              <div style="text-align: center; margin-bottom: 32px;">
                <a href="${inviteLink}" style="display: inline-block; background: linear-gradient(135deg, #3b82f6, #1d4ed8); color: white; text-decoration: none; padding: 16px 32px; border-radius: 12px; font-weight: 600; font-size: 16px;">
                  Accepter l'invitation
                </a>
              </div>
              
              <p style="color: #71717a; font-size: 14px; text-align: center; margin-bottom: 16px;">
                En tant qu'employé, vous pourrez enregistrer des ventes et utiliser la calculatrice.
              </p>
              
              <hr style="border: none; border-top: 1px solid #e4e4e7; margin: 24px 0;">
              
              <p style="color: #a1a1aa; font-size: 12px; text-align: center;">
                Ce lien expire dans 7 jours. Si vous n'avez pas demandé cette invitation, vous pouvez ignorer cet email.
              </p>
              
              <p style="color: #a1a1aa; font-size: 12px; text-align: center; margin-top: 16px;">
                Lien direct : <a href="${inviteLink}" style="color: #3b82f6;">${inviteLink}</a>
              </p>
            </div>
          </body>
        </html>
      `,
    });

    console.log("Email sent successfully:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error) {
    console.error("Error in send-invitation function:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);
