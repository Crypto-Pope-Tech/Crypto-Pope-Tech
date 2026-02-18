import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

// Support both sandbox and production
const NOWPAYMENTS_API_URL = Deno.env.get('NOWPAYMENTS_SANDBOX') === 'true'
  ? 'https://api-sandbox.nowpayments.io/v1'
  : 'https://api.nowpayments.io/v1';

interface CreatePaymentRequest {
  amount: number;
  currency: string;
  pay_currency: string;
  order_description?: string;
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

    const { amount, currency, pay_currency, order_description } = await req.json() as CreatePaymentRequest;

    if (!amount || amount <= 0) {
      throw new Error('Invalid amount');
    }

    if (!pay_currency) {
      throw new Error('Payment currency is required');
    }

    // First verify API key is valid
    console.log(`[NowPayments] Using API URL: ${NOWPAYMENTS_API_URL}`);
    
    const statusRes = await fetch(`${NOWPAYMENTS_API_URL}/status`, {
      headers: { 'x-api-key': NOWPAYMENTS_API_KEY },
    });
    const statusData = await statusRes.json();
    console.log('[NowPayments] API Status:', JSON.stringify(statusData));

    if (statusData.message !== 'OK') {
      throw new Error(`NowPayments API is not available: ${statusData.message || 'Unknown status'}`);
    }

    // Check minimum payment amount
    const minRes = await fetch(
      `${NOWPAYMENTS_API_URL}/min-amount?currency_from=${pay_currency.toLowerCase()}&currency_to=${(currency || 'usd').toLowerCase()}`,
      { headers: { 'x-api-key': NOWPAYMENTS_API_KEY } }
    );
    const minData = await minRes.json();
    console.log('[NowPayments] Min amount:', JSON.stringify(minData));

    // Generate unique order ID
    const order_id = `CP-${user.id.slice(0, 8)}-${Date.now()}`;

    // Get user's wallet
    const { data: wallet, error: walletError } = await supabase
      .from('wallets')
      .select('id')
      .eq('user_id', user.id)
      .single();

    if (walletError || !wallet) {
      throw new Error('Wallet not found');
    }

    // Create payment with NowPayments
    const paymentBody = {
      price_amount: amount,
      price_currency: currency || 'usd',
      pay_currency: pay_currency.toLowerCase(),
      order_id: order_id,
      order_description: order_description || `Crypto Pope Deposit - ${amount} ${currency || 'USD'}`,
      ipn_callback_url: `${supabaseUrl}/functions/v1/nowpayments-webhook`,
    };
    
    console.log('[NowPayments] Creating payment:', JSON.stringify(paymentBody));

    const paymentResponse = await fetch(`${NOWPAYMENTS_API_URL}/payment`, {
      method: 'POST',
      headers: {
        'x-api-key': NOWPAYMENTS_API_KEY,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(paymentBody),
    });

    const paymentData = await paymentResponse.json();
    console.log('[NowPayments] Response status:', paymentResponse.status);
    console.log('[NowPayments] Response:', JSON.stringify(paymentData));

    if (!paymentResponse.ok) {
      throw new Error(paymentData.message || paymentData.error || `NowPayments error: ${paymentResponse.status}`);
    }

    // Create pending transaction record
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .insert({
        wallet_id: wallet.id,
        type: 'deposit',
        token: pay_currency.toUpperCase(),
        amount: paymentData.pay_amount,
        status: 'pending',
        payment_address: paymentData.pay_address,
        nowpayments_id: paymentData.payment_id?.toString(),
        metadata: {
          order_id: order_id,
          price_amount: amount,
          price_currency: currency || 'usd',
          pay_currency: pay_currency,
          nowpayments_status: paymentData.payment_status,
        },
        created_by: user.id,
      })
      .select()
      .single();

    if (txError) {
      console.error('Failed to create transaction record:', txError);
    }

    return new Response(
      JSON.stringify({
        success: true,
        payment: {
          payment_id: paymentData.payment_id,
          pay_address: paymentData.pay_address,
          pay_amount: paymentData.pay_amount,
          pay_currency: paymentData.pay_currency,
          price_amount: paymentData.price_amount,
          price_currency: paymentData.price_currency,
          order_id: order_id,
          payment_status: paymentData.payment_status,
          valid_until: paymentData.valid_until,
          transaction_id: transaction?.id,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error creating payment:', error);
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
