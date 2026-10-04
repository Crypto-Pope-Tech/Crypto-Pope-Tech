import "https://deno.land/x/xhr@0.1.0/mod.ts";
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
      type, // 'buy' or 'sell'
      token,
      amount,
      price_per_unit,
      use_fiat_amount,
      fiat_amount,
    } = await req.json();

    // Validate inputs
    if (!type || !token || (!amount && !fiat_amount)) {
      return new Response(JSON.stringify({ error: 'Missing required fields' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    if (!['buy', 'sell'].includes(type)) {
      return new Response(JSON.stringify({ error: 'Invalid trade type' }), {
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

    // Get current price from cache (case-insensitive match)
    const { data: priceData } = await serviceClient
      .from('price_cache')
      .select('price_usd')
      .ilike('token', token)
      .single();

    const currentPrice = price_per_unit || priceData?.price_usd || 0;
    if (!currentPrice) {
      return new Response(JSON.stringify({ error: 'Unable to get current price' }), {
        status: 400,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Calculate amounts
    let tokenAmount = amount;
    let fiatValue = fiat_amount;

    if (use_fiat_amount && fiat_amount) {
      tokenAmount = fiat_amount / currentPrice;
    } else if (amount) {
      fiatValue = amount * currentPrice;
    }

    // Calculate fee (0.5%)
    const feeRate = 0.005;
    const fee = fiatValue * feeRate;
    const totalFiatCost = type === 'buy' ? fiatValue + fee : fiatValue - fee;

    console.log(`Trade order: ${type} ${tokenAmount} ${token} @ $${currentPrice}, total: $${totalFiatCost}, fee: $${fee}`);

    // Validate balance for trade
    if (type === 'buy') {
      // Check USD/fiat balance
      if (wallet.balance < totalFiatCost) {
        return new Response(JSON.stringify({ 
          error: 'Insufficient balance',
          required: totalFiatCost,
          available: wallet.balance,
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    } else {
      // Check token balance
      const { data: tokenBalance } = await serviceClient
        .from('balances')
        .select('amount')
        .eq('wallet_id', wallet.id)
        .eq('token', token)
        .single();

      if (!tokenBalance || tokenBalance.amount < tokenAmount) {
        return new Response(JSON.stringify({ 
          error: 'Insufficient token balance',
          required: tokenAmount,
          available: tokenBalance?.amount || 0,
        }), {
          status: 400,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        });
      }
    }

    // Create transaction record
    const { data: transaction, error: txError } = await serviceClient
      .from('transactions')
      .insert({
        wallet_id: wallet.id,
        type: 'trade',
        token,
        amount: tokenAmount,
        fee,
        status: 'processing',
        created_by: user.id,
        metadata: {
          trade_type: type,
          price_per_unit: currentPrice,
          fiat_value: fiatValue,
          total_cost: totalFiatCost,
        },
      })
      .select()
      .single();

    if (txError) {
      console.error('Error creating transaction:', txError);
      throw txError;
    }

    // Execute against the user's internal custodial ledger.
    if (type === 'buy') {
      // Deduct fiat balance
      await serviceClient
        .from('wallets')
        .update({ balance: wallet.balance - totalFiatCost })
        .eq('id', wallet.id);

      // Add token balance
      const { data: existingBalance } = await serviceClient
        .from('balances')
        .select('id, amount')
        .eq('wallet_id', wallet.id)
        .eq('token', token)
        .single();

      if (existingBalance) {
        await serviceClient
          .from('balances')
          .update({
            amount: existingBalance.amount + tokenAmount,
            usd_value: (existingBalance.amount + tokenAmount) * currentPrice,
          })
          .eq('id', existingBalance.id);
      } else {
        await serviceClient
          .from('balances')
          .insert({
            wallet_id: wallet.id,
            token,
            amount: tokenAmount,
            usd_value: tokenAmount * currentPrice,
          });
      }

      // Create position record
      await serviceClient
        .from('positions')
        .insert({
          wallet_id: wallet.id,
          token,
          qty: tokenAmount,
          fiat_value_at_purchase: fiatValue,
          acquired_at: new Date().toISOString(),
        });

    } else {
      // Sell: Add fiat balance
      await serviceClient
        .from('wallets')
        .update({ balance: wallet.balance + totalFiatCost })
        .eq('id', wallet.id);

      // Reduce token balance
      const { data: tokenBalance } = await serviceClient
        .from('balances')
        .select('id, amount')
        .eq('wallet_id', wallet.id)
        .eq('token', token)
        .single();

      if (tokenBalance) {
        const newAmount = tokenBalance.amount - tokenAmount;
        if (newAmount <= 0) {
          await serviceClient
            .from('balances')
            .delete()
            .eq('id', tokenBalance.id);
        } else {
          await serviceClient
            .from('balances')
            .update({
              amount: newAmount,
              usd_value: newAmount * currentPrice,
            })
            .eq('id', tokenBalance.id);
        }
      }
    }

    // Update transaction status to completed
    await serviceClient
      .from('transactions')
      .update({ status: 'completed' })
      .eq('id', transaction.id);

    // Write audit log
    await serviceClient
      .from('audit_logs')
      .insert({
        actor_id: user.id,
        action: `trade_${type}_completed`,
        target_type: 'transaction',
        target_id: transaction.id,
        details: {
          token,
          amount: tokenAmount,
          price: currentPrice,
          fiat_value: fiatValue,
          fee,
        },
      });

    console.log(`Trade completed: ${transaction.id}`);

    return new Response(JSON.stringify({
      success: true,
      transaction_id: transaction.id,
      trade_type: type,
      token,
      amount: tokenAmount,
      price_per_unit: currentPrice,
      fiat_value: fiatValue,
      fee,
      total_cost: totalFiatCost,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error creating trade order:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
