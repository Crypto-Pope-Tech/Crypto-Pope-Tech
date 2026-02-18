import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, serviceRoleKey);

    // Get auth user
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);

    if (authError || !user) {
      return new Response(
        JSON.stringify({ error: "Invalid token" }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const body = await req.json();
    const { token: cryptoToken, amount, action } = body;

    if (!cryptoToken || !action) {
      return new Response(
        JSON.stringify({ error: "Token and action are required" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // Get user's wallet
    const { data: wallet, error: walletError } = await supabase
      .from("wallets")
      .select("id")
      .eq("user_id", user.id)
      .single();

    if (walletError || !wallet) {
      return new Response(
        JSON.stringify({ error: "Wallet not found" }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    if (action === "subscribe") {
      // Check if already subscribed
      const { data: existing } = await supabase
        .from("earn_subscriptions")
        .select("id")
        .eq("wallet_id", wallet.id)
        .eq("token", cryptoToken.toUpperCase())
        .eq("status", "active")
        .single();

      if (existing) {
        return new Response(
          JSON.stringify({ error: "Already subscribed to earn for this token" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Get user's holding for this token
      const { data: holding } = await supabase
        .from("wallet_token_holding")
        .select("total_qty")
        .eq("wallet_id", wallet.id)
        .ilike("token", cryptoToken)
        .single();

      const availableQty = holding?.total_qty || 0;
      const subscribeAmount = amount || availableQty;

      if (subscribeAmount <= 0) {
        return new Response(
          JSON.stringify({ error: "No holdings available to subscribe" }),
          { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Create subscription
      const { data: subscription, error: subError } = await supabase
        .from("earn_subscriptions")
        .insert({
          wallet_id: wallet.id,
          token: cryptoToken.toUpperCase(),
          principal_qty: subscribeAmount,
          user_yield_rate: 0.25, // 25% daily to user
          platform_yield_rate: 0.25, // 25% daily to platform
        })
        .select()
        .single();

      if (subError) {
        throw new Error(`Failed to create subscription: ${subError.message}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: `Successfully subscribed ${subscribeAmount} ${cryptoToken} to Earn`,
          subscription,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    } else if (action === "unsubscribe") {
      // Find active subscription
      const { data: subscription, error: findError } = await supabase
        .from("earn_subscriptions")
        .select("*")
        .eq("wallet_id", wallet.id)
        .ilike("token", cryptoToken)
        .eq("status", "active")
        .single();

      if (findError || !subscription) {
        return new Response(
          JSON.stringify({ error: "No active subscription found" }),
          { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      // Update status to withdrawn
      const { error: updateError } = await supabase
        .from("earn_subscriptions")
        .update({ status: "withdrawn" })
        .eq("id", subscription.id);

      if (updateError) {
        throw new Error(`Failed to unsubscribe: ${updateError.message}`);
      }

      return new Response(
        JSON.stringify({
          success: true,
          message: `Successfully unsubscribed from Earn. Total earned: ${subscription.total_user_earned} ${cryptoToken}`,
          totalEarned: subscription.total_user_earned,
        }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    return new Response(
      JSON.stringify({ error: "Invalid action. Use 'subscribe' or 'unsubscribe'" }),
      { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
