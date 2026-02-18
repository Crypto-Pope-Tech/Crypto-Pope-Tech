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

    // Get all active earn subscriptions
    const { data: subscriptions, error: subError } = await supabase
      .from("earn_subscriptions")
      .select("*")
      .eq("status", "active");

    if (subError) {
      throw new Error(`Failed to fetch subscriptions: ${subError.message}`);
    }

    if (!subscriptions || subscriptions.length === 0) {
      return new Response(
        JSON.stringify({ message: "No active subscriptions", processed: 0 }),
        { headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const today = new Date().toISOString().split("T")[0];
    let processed = 0;
    let totalUserYield = 0;
    let totalPlatformYield = 0;

    for (const sub of subscriptions) {
      // Check if yield was already paid today
      const { data: existingYield } = await supabase
        .from("earn_yields")
        .select("id")
        .eq("subscription_id", sub.id)
        .eq("yield_date", today)
        .single();

      if (existingYield) {
        console.log(`Yield already paid for subscription ${sub.id} today`);
        continue;
      }

      // Calculate yields (25% each by default)
      const userYield = sub.principal_qty * sub.user_yield_rate;
      const platformYield = sub.principal_qty * sub.platform_yield_rate;

      // Insert yield record
      const { error: yieldError } = await supabase.from("earn_yields").insert({
        subscription_id: sub.id,
        wallet_id: sub.wallet_id,
        token: sub.token,
        principal_at_time: sub.principal_qty,
        user_yield_amount: userYield,
        platform_yield_amount: platformYield,
        yield_date: today,
      });

      if (yieldError) {
        console.error(`Failed to insert yield for ${sub.id}: ${yieldError.message}`);
        continue;
      }

      // Update subscription totals
      const { error: updateError } = await supabase
        .from("earn_subscriptions")
        .update({
          total_user_earned: sub.total_user_earned + userYield,
          total_platform_earned: sub.total_platform_earned + platformYield,
          last_yield_at: new Date().toISOString(),
        })
        .eq("id", sub.id);

      if (updateError) {
        console.error(`Failed to update subscription ${sub.id}: ${updateError.message}`);
        continue;
      }

      // Add earned tokens to user's position
      const { error: posError } = await supabase.from("positions").insert({
        wallet_id: sub.wallet_id,
        token: sub.token,
        qty: userYield,
        acquired_at: new Date().toISOString(),
        lot_reference: `EARN-${sub.id}-${today}`,
        fiat_value_at_purchase: 0, // Earned for free
      });

      if (posError) {
        console.error(`Failed to add position for ${sub.id}: ${posError.message}`);
      }

      processed++;
      totalUserYield += userYield;
      totalPlatformYield += platformYield;
    }

    console.log(`Processed ${processed} subscriptions. User yield: ${totalUserYield}, Platform yield: ${totalPlatformYield}`);

    return new Response(
      JSON.stringify({
        success: true,
        processed,
        totalUserYield,
        totalPlatformYield,
        date: today,
      }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error processing yields:", error);
    const message = error instanceof Error ? error.message : "Unknown error";
    return new Response(
      JSON.stringify({ error: message }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
