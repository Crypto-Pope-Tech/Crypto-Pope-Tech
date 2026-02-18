import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-webhook-signature',
};

// HMAC signature verification
async function verifyHmacSignature(payload: string, signature: string, secret: string): Promise<boolean> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signatureBuffer = await crypto.subtle.sign("HMAC", key, encoder.encode(payload));
  const computedSignature = Array.from(new Uint8Array(signatureBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
  return computedSignature === signature;
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const webhookSecret = Deno.env.get('MOONPAY_WEBHOOK_SECRET') || 'test-secret';

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get raw body for signature verification
    const rawBody = await req.text();
    const signature = req.headers.get('x-webhook-signature') || '';

    // Verify HMAC signature (skip in test mode)
    if (webhookSecret !== 'test-secret') {
      const isValid = await verifyHmacSignature(rawBody, signature, webhookSecret);
      if (!isValid) {
        console.error('Invalid webhook signature');
        return new Response(JSON.stringify({ error: 'Invalid signature' }), {
          status: 401,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    const payload = JSON.parse(rawBody);
    console.log('Received deposit webhook:', JSON.stringify(payload));

    const {
      transaction_id,
      wallet_id,
      token,
      amount,
      status,
      provider = 'moonpay',
      external_txid,
    } = payload;

    // Validate required fields
    if (!wallet_id || !token || !amount) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Check if transaction exists, if not create one
    if (transaction_id) {
      // Update existing transaction
      const { error: updateError } = await supabase
        .from('transactions')
        .update({
          status: status || 'processing',
          external_txid,
          updated_at: new Date().toISOString(),
        })
        .eq('id', transaction_id);

      if (updateError) {
        console.error('Error updating transaction:', updateError);
        throw updateError;
      }
    } else {
      // Create new deposit transaction
      const { data: newTx, error: insertError } = await supabase
        .from('transactions')
        .insert({
          wallet_id,
          type: 'deposit',
          token,
          amount,
          status: status || 'processing',
          provider,
          external_txid,
          metadata: payload,
        })
        .select()
        .single();

      if (insertError) {
        console.error('Error creating transaction:', insertError);
        throw insertError;
      }

      // If completed, update balances
      if (status === 'completed') {
        // Upsert balance
        const { data: existingBalance } = await supabase
          .from('balances')
          .select('amount')
          .eq('wallet_id', wallet_id)
          .eq('token', token)
          .single();

        if (existingBalance) {
          await supabase
            .from('balances')
            .update({
              amount: existingBalance.amount + amount,
              last_updated: new Date().toISOString(),
            })
            .eq('wallet_id', wallet_id)
            .eq('token', token);
        } else {
          await supabase
            .from('balances')
            .insert({
              wallet_id,
              token,
              amount,
              usd_value: amount, // TODO: multiply by price
            });
        }

        // Create position record
        await supabase
          .from('positions')
          .insert({
            wallet_id,
            token,
            qty: amount,
            acquired_at: new Date().toISOString(),
          });
      }
    }

    // Write to audit log
    await supabase
      .from('audit_logs')
      .insert({
        action: 'deposit_webhook_processed',
        target_type: 'transaction',
        target_id: transaction_id,
        details: { provider, token, amount, status },
      });

    console.log('Deposit webhook processed successfully');

    return new Response(JSON.stringify({ success: true }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error processing deposit webhook:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
