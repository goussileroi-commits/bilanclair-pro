import { serve } from "https://deno.land/std@0.190.0/http/server.ts";

const RESEND_API_KEY = Deno.env.get("RESEND_API_KEY");
const SUPER_ADMIN_EMAIL = "goussileroi@gmail.com";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface NotifyPaymentRequest {
  type: "new_request" | "approved" | "rejected";
  userName?: string;
  userEmail?: string;
  businessName?: string;
  plan?: string;
  duration?: number;
  amount?: number;
  paymentMethod?: string;
  code?: string;
  reason?: string;
}

const PLAN_LABELS: Record<string, string> = {
  free: "Gratuit",
  pro: "Pro",
  premium: "Premium",
};

async function sendEmail(to: string[], subject: string, html: string) {
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${RESEND_API_KEY}`,
    },
    body: JSON.stringify({
      from: "Bilan Clair Pro <onboarding@resend.dev>",
      to,
      subject,
      html,
    }),
  });
  
  if (!res.ok) {
    const errorData = await res.text();
    throw new Error(`Failed to send email: ${errorData}`);
  }
  
  return res.json();
}

const handler = async (req: Request): Promise<Response> => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const payload: NotifyPaymentRequest = await req.json();
    console.log("Notify payment request:", payload);

    let emailResponse;

    if (payload.type === "new_request") {
      // Notify super admin of new payment request
      emailResponse = await sendEmail(
        [SUPER_ADMIN_EMAIL],
        `🔔 Nouvelle demande de paiement - ${payload.userName}`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #6366f1, #8b5cf6); padding: 20px; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">Nouvelle demande de paiement</h1>
            </div>
            <div style="padding: 20px; background: #f9fafb; border-radius: 0 0 10px 10px;">
              <table style="width: 100%; border-collapse: collapse;">
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Client:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${payload.userName || "N/A"}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Email:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${payload.userEmail}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Entreprise:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${payload.businessName || "N/A"}</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Plan:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb;">${PLAN_LABELS[payload.plan || "free"]} - ${payload.duration} mois</td>
                </tr>
                <tr>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-weight: bold;">Montant:</td>
                  <td style="padding: 10px; border-bottom: 1px solid #e5e7eb; font-size: 18px; color: #059669;"><strong>${payload.amount?.toLocaleString()} FCFA</strong></td>
                </tr>
                <tr>
                  <td style="padding: 10px; font-weight: bold;">Méthode:</td>
                  <td style="padding: 10px; text-transform: uppercase;">${payload.paymentMethod}</td>
                </tr>
              </table>
              <div style="margin-top: 20px; text-align: center;">
                <p style="color: #6b7280;">Connectez-vous au panel Super Admin pour valider ce paiement.</p>
              </div>
            </div>
          </div>
        `
      );
    } else if (payload.type === "approved") {
      // Notify user that payment was approved
      emailResponse = await sendEmail(
        [payload.userEmail!],
        `✅ Paiement validé - Votre code d'activation`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 20px; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">🎉 Paiement validé !</h1>
            </div>
            <div style="padding: 20px; background: #f9fafb; border-radius: 0 0 10px 10px;">
              <p>Bonjour ${payload.userName || ""},</p>
              <p>Votre paiement pour le plan <strong>${PLAN_LABELS[payload.plan || "pro"]}</strong> (${payload.duration} mois) a été validé avec succès.</p>
              
              <div style="background: white; border: 2px dashed #6366f1; border-radius: 10px; padding: 20px; margin: 20px 0; text-align: center;">
                <p style="margin: 0 0 10px 0; color: #6b7280;">Votre code d'activation :</p>
                <code style="font-size: 32px; font-weight: bold; color: #6366f1; letter-spacing: 3px;">${payload.code}</code>
              </div>
              
              <p><strong>Comment utiliser votre code :</strong></p>
              <ol>
                <li>Connectez-vous à l'application Bilan Clair Pro</li>
                <li>Allez dans Paramètres → Abonnement</li>
                <li>Entrez votre code d'activation</li>
                <li>Profitez de toutes les fonctionnalités !</li>
              </ol>
              
              <p style="color: #6b7280; font-size: 14px; margin-top: 20px;">
                Ce code est à usage unique et personnel. Ne le partagez pas.
              </p>
              
              <div style="margin-top: 30px; text-align: center;">
                <p style="color: #6b7280;">Merci pour votre confiance !</p>
                <p style="color: #6b7280;">L'équipe Bilan Clair Pro - KING_DIGIT</p>
              </div>
            </div>
          </div>
        `
      );
    } else if (payload.type === "rejected") {
      // Notify user that payment was rejected
      emailResponse = await sendEmail(
        [payload.userEmail!],
        `❌ Demande de paiement refusée`,
        `
          <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
            <div style="background: linear-gradient(135deg, #dc2626, #ef4444); padding: 20px; border-radius: 10px 10px 0 0;">
              <h1 style="color: white; margin: 0;">Demande refusée</h1>
            </div>
            <div style="padding: 20px; background: #f9fafb; border-radius: 0 0 10px 10px;">
              <p>Bonjour ${payload.userName || ""},</p>
              <p>Malheureusement, votre demande de paiement n'a pas pu être validée.</p>
              
              <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 15px; margin: 20px 0;">
                <p style="margin: 0; font-weight: bold;">Raison :</p>
                <p style="margin: 10px 0 0 0;">${payload.reason || "Non spécifiée"}</p>
              </div>
              
              <p>Si vous pensez qu'il s'agit d'une erreur, veuillez nous contacter via WhatsApp ou réessayer avec un nouveau reçu de paiement.</p>
              
              <div style="margin-top: 30px; text-align: center;">
                <a href="https://wa.me/22901694687" style="background: #25d366; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
                  Contacter le support WhatsApp
                </a>
              </div>
              
              <div style="margin-top: 30px; text-align: center;">
                <p style="color: #6b7280;">L'équipe Bilan Clair Pro - KING_DIGIT</p>
              </div>
            </div>
          </div>
        `
      );
    }

    console.log("Email sent:", emailResponse);

    return new Response(JSON.stringify({ success: true, emailResponse }), {
      status: 200,
      headers: { "Content-Type": "application/json", ...corsHeaders },
    });
  } catch (error: any) {
    console.error("Error in notify-payment:", error);
    return new Response(
      JSON.stringify({ error: error.message }),
      {
        status: 500,
        headers: { "Content-Type": "application/json", ...corsHeaders },
      }
    );
  }
};

serve(handler);
