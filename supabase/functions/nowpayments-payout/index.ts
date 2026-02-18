import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const NOWPAYMENTS_API_URL = 'https://api.nowpayments.io/v1';

// Minimum payout amounts by currency
const MIN_PAYOUT: Record<string, number> = {
  BTC: 0.0001,
  ETH: 0.001,
  USDT: 10,
  USDC: 10,
  LTC: 0.01,
  XRP: 10,
  BNB: 0.01,
  DOGE: 50,
};

interface PayoutRequest {
  amount: number;
  currency: string;
  address: string;
  pin: string;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const NOWPAYMENTS_API_KEY = Deno.env.get('NOWPAYMENTS_API_KEY');
    if (!NOWPAYMENTS_API_KEY) {
      throw new Error('NOWPAYMENTS_API_KEY is not configured');
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Verify JWT token
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      throw new Error('Missing authorization header');
    }

    const { data: { user }, error: authError } = await supabase.auth.getUser(
      authHeader.replace('Bearer ', '')
    );

    if (authError || !user) {
      throw new Error('Unauthorized');
    }

    const { amount, currency, address, pin } = await req.json() as PayoutRequest;

    // Validate input
    if (!amount || amount <= 0) {
      throw new Error('Invalid amount');
    }

    if (!currency) {
      throw new Error('Currency is required');
    }

    if (!address) {
      throw new Error('Destination address is required');
    }

    // Check minimum payout
    const minAmount = MIN_PAYOUT[currency.toUpperCase()] || 10;
    if (amount < minAmount) {
      throw new Error(`Minimum payout for ${currency.toUpperCase()} is ${minAmount}`);
    }

    // Verify PIN
    const { data: profile } = await supabase
      .from('profiles')
      .select('transaction_pin_hash, pin_attempts, pin_locked_until')
      .eq('user_id', user.id)
      .single();

    if (!profile?.transaction_pin_hash) {
      throw new Error('Please set up your transaction PIN first');
    }

    if (profile.pin_locked_until && new Date(profile.pin_locked_until) > new Date()) {
      throw new Error('Account is temporarily locked. Please try again later.');
    }

    // Simple PIN verification (in production, use proper hashing)
    if (profile.transaction_pin_hash !== pin) {
      // Increment failed attempts
      const newAttempts = (profile.pin_attempts || 0) + 1;
      const lockUntil = newAttempts >= 5 ? new Date(Date.now() + 30 * 60 * 1000).toISOString() : null;

      await supabase
        .from('profiles')
        .update({
          pin_attempts: newAttempts,
          pin_locked_until: lockUntil,
        })
        .eq('user_id', user.id);

      throw new Error('Invalid PIN');
    }

    // Reset PIN attempts on success
    await supabase
      .from('profiles')
      .update({ pin_attempts: 0, pin_locked_until: null })
      .eq('user_id', user.id);

    // Get user's wallet and check balance
    const { data: wallet } = await supabase
      .from('wallets')
      .select('id, balance')
      .eq('user_id', user.id)
      .single();

    if (!wallet) {
      throw new Error('Wallet not found');
    }

    // Check if user has sufficient balance in the currency
    const { data: position } = await supabase
      .from('positions')
      .select('qty')
      .eq('wallet_id', wallet.id)
      .eq('token', currency.toUpperCase())
      .single();

    const availableBalance = position?.qty || 0;
    if (availableBalance < amount) {
      throw new Error(`Insufficient ${currency.toUpperCase()} balance. Available: ${availableBalance}`);
    }

    // Create withdrawal request in database (requires admin approval)
    const { data: withdrawal, error: withdrawalError } = await supabase
      .from('withdrawals')
      .insert({
        user_id: user.id,
        amount: amount,
        token: currency.toUpperCase(),
        destination: address,
        external_wallet: address,
        status: 'pending',
        approvals_required: 1,
        approvals_received: 0,
      })
      .select()
      .single();

    if (withdrawalError) {
      console.error('Failed to create withdrawal:', withdrawalError);
      throw new Error('Failed to create withdrawal request');
    }

    // Create transaction record
    await supabase
      .from('transactions')
      .insert({
        wallet_id: wallet.id,
        type: 'withdrawal',
        token: currency.toUpperCase(),
        amount: amount,
        status: 'pending',
        metadata: {
          withdrawal_id: withdrawal.id,
          destination: address,
          requires_approval: true,
        },
        created_by: user.id,
      });

    // Send notification
    await supabase
      .from('notification_history')
      .insert({
        user_id: user.id,
        type: 'withdrawal',
        title: 'Withdrawal Request Submitted',
        body: `Your withdrawal request for ${amount} ${currency.toUpperCase()} is pending approval.`,
        data: {
          withdrawal_id: withdrawal.id,
          amount: amount,
          currency: currency,
        },
      });

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Withdrawal request submitted successfully',
        withdrawal: {
          id: withdrawal.id,
          amount: amount,
          currency: currency.toUpperCase(),
          destination: address,
          status: 'pending',
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Payout error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});
