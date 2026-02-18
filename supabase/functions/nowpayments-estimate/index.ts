import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const NOWPAYMENTS_API_URL = 'https://api.nowpayments.io/v1';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const NOWPAYMENTS_API_KEY = Deno.env.get('NOWPAYMENTS_API_KEY');
    if (!NOWPAYMENTS_API_KEY) {
      throw new Error('NOWPAYMENTS_API_KEY is not configured');
    }

    const url = new URL(req.url);
    const amount = url.searchParams.get('amount');
    const currency_from = url.searchParams.get('currency_from') || 'usd';
    const currency_to = url.searchParams.get('currency_to');

    if (!amount || !currency_to) {
      throw new Error('Amount and currency_to are required');
    }

    // Get estimate from NowPayments
    const estimateResponse = await fetch(
      `${NOWPAYMENTS_API_URL}/estimate?amount=${amount}&currency_from=${currency_from}&currency_to=${currency_to}`,
      {
        method: 'GET',
        headers: {
          'x-api-key': NOWPAYMENTS_API_KEY,
        },
      }
    );

    const estimateData = await estimateResponse.json();

    if (!estimateResponse.ok) {
      throw new Error(estimateData.message || 'Failed to get estimate');
    }

    return new Response(
      JSON.stringify({
        success: true,
        estimate: {
          currency_from: estimateData.currency_from,
          currency_to: estimateData.currency_to,
          amount_from: parseFloat(amount),
          estimated_amount: estimateData.estimated_amount,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Estimate error:', error);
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
