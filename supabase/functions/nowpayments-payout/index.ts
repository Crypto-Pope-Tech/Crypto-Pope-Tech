import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3.25.76";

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

const PayoutSchema = z.object({
  amount: z.number().positive().finite(),
  currency: z.string().min(1).max(20),
  address: z.string().min(1).max(255),
  pin: z.string().regex(/^\d{6}$/),
});

async function hashPin(pin: string): Promise<string> {
  const encoder = new TextEncoder();
  const pepper = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.slice(0, 16) ?? '';
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoder.encode(pin + pepper));
  return Array.from(new Uint8Array(hashBuffer)).map((byte) => byte.toString(16).padStart(2, '0')).join('');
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

    const parsed = PayoutSchema.safeParse(await req.json());
    if (!parsed.success) return new Response(JSON.stringify({ success: false, error: 'Invalid withdrawal details' }), { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } });
    const { amount, currency, address, pin } = parsed.data as PayoutRequest;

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

    if (!pin || !/^\d{6}$/.test(pin) || profile.transaction_pin_hash !== await hashPin(pin)) {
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

    const { data: withdrawal, error: withdrawalError } = await supabase.rpc('create_withdrawal_request', {
      _user_id: user.id,
      _amount: amount,
      _token: currency.toUpperCase(),
      _destination: address,
    });
    if (withdrawalError) throw new Error(withdrawalError.message);

    return new Response(
      JSON.stringify({
        success: true,
        message: 'Withdrawal request submitted successfully',
        withdrawal: {
          id: withdrawal.withdrawal_id,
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
