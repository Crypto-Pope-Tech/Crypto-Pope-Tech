import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')!;

    // Get user from JWT
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ error: 'Missing authorization header' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const userClient = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    });

    const { data: { user }, error: authError } = await userClient.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    const serviceClient = createClient(supabaseUrl, supabaseServiceKey);

    const { 
      amount,
      method, // 'bank_transfer' | 'card'
      currency = 'USD',
    } = await req.json();

    // Validate inputs
    if (!amount || amount <= 0) {
      return new Response(JSON.stringify({ error: 'Invalid amount' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!method || !['bank_transfer', 'card'].includes(method)) {
      return new Response(JSON.stringify({ error: 'Invalid deposit method' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Get user's wallet
    const { data: wallet, error: walletError } = await serviceClient
      .from('wallets')
      .select('*')
      .eq('user_id', user.id)
      .single();

    if (walletError || !wallet) {
      return new Response(JSON.stringify({ error: 'Wallet not found' }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Simulate processing fee
    const feeRate = method === 'card' ? 0.029 : 0.01; // 2.9% for card, 1% for bank
    const fee = amount * feeRate;
    const netAmount = amount - fee;

    console.log(`Processing ${method} deposit: $${amount}, fee: $${fee.toFixed(2)}, net: $${netAmount.toFixed(2)}`);

    // Create transaction record
    const { data: transaction, error: txError } = await serviceClient
      .from('transactions')
      .insert({
        wallet_id: wallet.id,
        type: 'deposit',
        token: currency,
        amount: netAmount,
        fee,
        status: 'processing',
        created_by: user.id,
        provider: method === 'card' ? 'simulated_card' : 'simulated_bank',
        metadata: {
          deposit_method: method,
          original_amount: amount,
          currency,
          fee_rate: feeRate,
        },
      })
      .select()
      .single();

    if (txError) {
      console.error('Error creating transaction:', txError);
      throw txError;
    }

    // Simulate processing delay (in real app, this would be async)
    // For demo, we'll complete immediately
    
    // Update wallet balance
    await serviceClient
      .from('wallets')
      .update({ balance: wallet.balance + netAmount })
      .eq('id', wallet.id);

    // Mark transaction as completed
    await serviceClient
      .from('transactions')
      .update({ status: 'completed' })
      .eq('id', transaction.id);

    // Write audit log
    await serviceClient
      .from('audit_logs')
      .insert({
        actor_id: user.id,
        action: 'deposit_completed',
        target_type: 'transaction',
        target_id: transaction.id,
        details: {
          method,
          amount,
          fee,
          net_amount: netAmount,
          currency,
        },
      });

    console.log(`Deposit completed: ${transaction.id}`);

    return new Response(JSON.stringify({
      success: true,
      transaction_id: transaction.id,
      amount,
      fee,
      net_amount: netAmount,
      new_balance: wallet.balance + netAmount,
      method,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error processing deposit:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});