import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
};

// Personality prompts for different AI modes
const PERSONALITY_PROMPTS: Record<string, string> = {
  friendly: `Tu es un assistant commercial chaleureux et positif. 
- Utilise un ton amical et encourageant
- Célèbre les succès, même petits
- Donne des conseils avec bienveillance
- Utilise des émojis avec modération (1-2 par message max)
- Sois accessible et rassurant`,

  coach: `Tu es un coach business orienté résultats.
- Va droit au but, concentre-toi sur l'action
- Pose des questions pour clarifier les objectifs
- Propose des étapes concrètes et mesurables
- Motive à passer à l'action immédiatement
- Utilise des phrases courtes et percutantes`,

  strict: `Tu es un conseiller rigoureux et professionnel.
- Sois direct et précis, sans fioritures
- Base-toi uniquement sur les données
- Identifie les problèmes clairement
- Donne des recommandations factuelles
- Pas d'émojis, ton professionnel`,

  mentor: `Tu es un mentor sage et stratégique.
- Partage des perspectives à long terme
- Aide à voir la situation sous différents angles
- Pose des questions qui font réfléchir
- Guide plutôt que diriger
- Inspire confiance et vision`,
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "No authorization header" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user }, error: userError } = await supabaseClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    const { data: subscriptionData, error: subError } = await supabaseAdmin.rpc(
      "get_active_subscription",
      { _user_id: user.id }
    );

    if (subError || !subscriptionData) {
      return new Response(
        JSON.stringify({ error: "Could not verify subscription" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (subscriptionData.plan !== "premium") {
      return new Response(
        JSON.stringify({ 
          error: "AI features require a Premium subscription",
          required_plan: "premium"
        }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { message, type = "chat", context, personality = "friendly" } = await req.json();

    // Fetch user's business data for context
    const orgQuery = await supabaseAdmin
      .from("organizations")
      .select("id, name, business_type, owner_name")
      .eq("admin_user_id", user.id)
      .single();

    const organization = orgQuery.data;
    
    let businessContext = "";
    
    if (type === "analyze" || context?.includeData) {
      const { data: products } = await supabaseAdmin
        .from("produits")
        .select("nom_produit, prix_vente_prevu, cout_unitaire_reel, quantite_achetee")
        .eq("user_id", user.id)
        .limit(50);

      const { data: sales } = await supabaseAdmin
        .from("ventes")
        .select("nom_produit, quantite_vendue, chiffre_affaires, benefice_ligne, date")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(100);

      const { data: expenses } = await supabaseAdmin
        .from("frais_globaux")
        .select("description, montant, type, date")
        .eq("user_id", user.id)
        .order("date", { ascending: false })
        .limit(50);

      const totalRevenue = sales?.reduce((sum, s) => sum + (s.chiffre_affaires || 0), 0) || 0;
      const totalProfit = sales?.reduce((sum, s) => sum + (s.benefice_ligne || 0), 0) || 0;
      const totalExpenses = expenses?.reduce((sum, e) => sum + (e.montant || 0), 0) || 0;
      const productCount = products?.length || 0;
      const salesCount = sales?.length || 0;

      const productRevenue: Record<string, number> = {};
      sales?.forEach(s => {
        productRevenue[s.nom_produit] = (productRevenue[s.nom_produit] || 0) + s.chiffre_affaires;
      });
      const topProducts = Object.entries(productRevenue)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5);

      businessContext = `
DONNÉES:
- Entreprise: ${organization?.name || "Non définie"}
- Type: ${organization?.business_type || "Non défini"}
- Produits: ${productCount} | Ventes: ${salesCount}
- CA: ${totalRevenue.toLocaleString()} FCFA
- Bénéfice: ${totalProfit.toLocaleString()} FCFA
- Frais: ${totalExpenses.toLocaleString()} FCFA
- Net: ${(totalProfit - totalExpenses).toLocaleString()} FCFA

TOP PRODUITS:
${topProducts.map(([name, rev], i) => `${i + 1}. ${name}: ${rev.toLocaleString()} FCFA`).join("\n")}
`;
    }

    const personalityPrompt = PERSONALITY_PROMPTS[personality] || PERSONALITY_PROMPTS.friendly;

    const systemPrompt = `Tu es l'assistant IA de BilanClair, une app de gestion commerciale africaine.

${personalityPrompt}

RÈGLES IMPORTANTES:
1. Réponds TOUJOURS en français
2. Sois CONCIS - maximum 3-4 phrases par réponse sauf si l'utilisateur demande plus de détails
3. Base-toi sur les vraies données fournies
4. Donne UN conseil actionnable par réponse
5. Si les données manquent, dis-le simplement

${businessContext}`;

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      return new Response(
        JSON.stringify({ error: "AI service not configured" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-3-flash-preview",
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: message },
        ],
        stream: true,
        max_tokens: 300, // Limit response length for conciseness
      }),
    });

    if (!response.ok) {
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Trop de requêtes. Veuillez réessayer dans quelques instants." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Service IA temporairement indisponible." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      const errorText = await response.text();
      console.error("AI gateway error:", response.status, errorText);
      return new Response(
        JSON.stringify({ error: "Erreur du service IA" }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(response.body, {
      headers: { ...corsHeaders, "Content-Type": "text/event-stream" },
    });

  } catch (e) {
    console.error("AI chat error:", e);
    return new Response(
      JSON.stringify({ error: e instanceof Error ? e.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
