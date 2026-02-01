import { serve } from "https://deno.land/std@0.190.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface VerifyPasswordRequest {
  organizationId: string;
  password: string;
}

// Rate limit configuration
const MAX_ATTEMPTS = 5;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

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

    // Create Supabase client with user's token to verify they are authenticated
    const supabaseUserClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authHeader } } }
    );

    // 2. Get authenticated user
    const { data: { user }, error: userError } = await supabaseUserClient.auth.getUser();
    if (userError || !user) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    const { organizationId, password }: VerifyPasswordRequest = await req.json();

    // 3. Validate input
    if (!organizationId || !password) {
      return new Response(
        JSON.stringify({ error: "Missing required fields" }),
        { status: 400, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Use service role client for privileged operations
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? ""
    );

    // 4. Get organization and verify user is admin
    const { data: organization, error: orgFetchError } = await supabaseAdmin
      .from("organizations")
      .select("id, admin_user_id")
      .eq("id", organizationId)
      .single();

    if (orgFetchError || !organization) {
      return new Response(
        JSON.stringify({ error: "Organization not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // Verify user is the admin (either admin_user_id OR has admin role in user_roles)
    const isOrgAdmin = organization.admin_user_id === user.id;
    
    let hasAdminRole = false;
    if (!isOrgAdmin) {
      const { data: userRole } = await supabaseAdmin
        .from("user_roles")
        .select("role")
        .eq("user_id", user.id)
        .eq("organization_id", organizationId)
        .eq("role", "admin")
        .maybeSingle();
      
      hasAdminRole = !!userRole;
    }

    if (!isOrgAdmin && !hasAdminRole) {
      return new Response(
        JSON.stringify({ error: "Forbidden: Not authorized as admin of this organization" }),
        { status: 403, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 5. Check rate limit - count recent attempts by this user
    const windowStart = new Date(Date.now() - RATE_LIMIT_WINDOW_MS).toISOString();
    const { data: recentAttempts, error: attemptsError } = await supabaseAdmin
      .from("password_verification_attempts")
      .select("*")
      .eq("user_id", user.id)
      .gte("attempt_time", windowStart)
      .order("attempt_time", { ascending: false });

    if (attemptsError) {
      console.error("Error checking rate limit:", attemptsError);
    }

    const attemptCount = recentAttempts?.length || 0;

    // If rate limited, block the request
    if (attemptCount >= MAX_ATTEMPTS) {
      // Log the blocked attempt
      await supabaseAdmin.from("password_verification_attempts").insert({
        user_id: user.id,
        organization_id: organizationId,
        success: false
      });

      console.log(`Rate limit exceeded for user ${user.id}. Attempt count: ${attemptCount + 1}`);

      return new Response(
        JSON.stringify({ 
          error: "Trop de tentatives. Veuillez réessayer dans 15 minutes.",
          rateLimited: true 
        }),
        { status: 429, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 6. Get admin's email from profiles
    const { data: adminProfile, error: profileError } = await supabaseAdmin
      .from("profiles")
      .select("email")
      .eq("user_id", organization.admin_user_id)
      .single();

    if (profileError || !adminProfile?.email) {
      return new Response(
        JSON.stringify({ error: "Admin profile not found" }),
        { status: 404, headers: { "Content-Type": "application/json", ...corsHeaders } }
      );
    }

    // 7. Verify password using signInWithPassword on a fresh client
    // This doesn't affect the user's session since it's server-side
    const verificationClient = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? ""
    );

    const { error: signInError } = await verificationClient.auth.signInWithPassword({
      email: adminProfile.email,
      password: password,
    });

    const verified = !signInError;

    // 8. Log the attempt for rate limiting and audit
    await supabaseAdmin.from("password_verification_attempts").insert({
      user_id: user.id,
      organization_id: organizationId,
      success: verified
    });

    console.log(`Password verification attempt by user ${user.id}: ${verified ? 'success' : 'failed'}. Total attempts in window: ${attemptCount + 1}`);

    // 9. Return verification result
    return new Response(
      JSON.stringify({ verified }),
      { status: 200, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );

  } catch (error) {
    console.error("Error in verify-admin-password function:", error);
    return new Response(
      JSON.stringify({ error: "Internal server error" }),
      { status: 500, headers: { "Content-Type": "application/json", ...corsHeaders } }
    );
  }
};

serve(handler);