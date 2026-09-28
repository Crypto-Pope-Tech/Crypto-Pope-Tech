import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) throw new Error("Please sign in again");

    const url = Deno.env.get("SUPABASE_URL") ?? "";
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY") ?? "";
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "";
    const userClient = createClient(url, anonKey, { global: { headers: { Authorization: authHeader } } });
    const serviceClient = createClient(url, serviceKey);
    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) throw new Error("Unauthorized");

    const body = await req.json();
    const action = String(body.action ?? "");
    let result;

    if (action === "transfer") {
      result = await serviceClient.rpc("execute_internal_transfer", {
        _user_id: user.id,
        _recipient_address: String(body.recipient_address ?? ""),
        _token: String(body.token ?? ""),
        _amount: Number(body.amount),
      });
    } else if (action === "swap") {
      result = await serviceClient.rpc("execute_token_swap", {
        _user_id: user.id,
        _from_token: String(body.from_token ?? ""),
        _to_token: String(body.to_token ?? ""),
        _from_amount: Number(body.from_amount),
      });
    } else {
      throw new Error("Unsupported money movement");
    }

    if (result.error) throw result.error;
    return new Response(JSON.stringify(result.data), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : "Request failed" }), {
      status: 400,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});