import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

    // Support both GET query param and POST body
    let paymentId: string | null = null;
    const url = new URL(req.url);
    paymentId = url.searchParams.get('payment_id');
    
    if (!paymentId && req.method === 'POST') {
      try {
        const body = await req.json();
        paymentId = body.payment_id;
      } catch {}
    }

    if (!paymentId) {
      throw new Error('Payment ID is required');
    }

    // Check if user owns this payment
    const { data: transaction } = await supabase
      .from('transactions')
      .select('*, wallets!inner(user_id)')
      .eq('nowpayments_id', paymentId)
      .single();

    if (!transaction || transaction.wallets.user_id !== user.id) {
      throw new Error('Payment not found');
    }

    // Get status from NowPayments
    const statusResponse = await fetch(`${NOWPAYMENTS_API_URL}/payment/${paymentId}`, {
      method: 'GET',
      headers: {
        'x-api-key': NOWPAYMENTS_API_KEY,
      },
    });

    const statusData = await statusResponse.json();

    if (!statusResponse.ok) {
      throw new Error(statusData.message || 'Failed to get payment status');
    }

    return new Response(
      JSON.stringify({
        success: true,
        status: statusData.payment_status,
        payment: {
          payment_id: statusData.payment_id,
          payment_status: statusData.payment_status,
          pay_address: statusData.pay_address,
          pay_amount: statusData.pay_amount,
          pay_currency: statusData.pay_currency,
          actually_paid: statusData.actually_paid,
          price_amount: statusData.price_amount,
          price_currency: statusData.price_currency,
          created_at: statusData.created_at,
          updated_at: statusData.updated_at,
        },
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('Error getting payment status:', error);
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
