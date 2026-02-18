import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { createHmac } from "https://deno.land/std@0.168.0/node/crypto.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-nowpayments-sig, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

interface WebhookPayload {
  payment_id: number;
  payment_status: string;
  pay_address: string;
  price_amount: number;
  price_currency: string;
  pay_amount: number;
  pay_currency: string;
  actually_paid: number;
  outcome_amount: number;
  outcome_currency: string;
  order_id: string;
  order_description: string;
}

function verifySignature(payload: string, signature: string, secret: string): boolean {
  try {
    const hmac = createHmac('sha512', secret);
    hmac.update(payload);
    const calculatedSignature = hmac.digest('hex');
    return calculatedSignature === signature;
  } catch (error) {
    console.error('Signature verification error:', error);
    return false;
  }
}

serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const NOWPAYMENTS_IPN_SECRET = Deno.env.get('NOWPAYMENTS_IPN_SECRET');
    if (!NOWPAYMENTS_IPN_SECRET) {
      console.error('NOWPAYMENTS_IPN_SECRET is not configured');
      return new Response('Configuration error', { status: 500 });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // Get the raw body for signature verification
    const rawBody = await req.text();
    const signature = req.headers.get('x-nowpayments-sig') || '';

    // Verify signature
    const isValid = verifySignature(rawBody, signature, NOWPAYMENTS_IPN_SECRET);
    
    const payload: WebhookPayload = JSON.parse(rawBody);

    console.log('Received webhook:', {
      payment_id: payload.payment_id,
      payment_status: payload.payment_status,
      order_id: payload.order_id,
      signature_valid: isValid,
    });

    // Log webhook to database
    const { error: logError } = await supabase
      .from('payment_webhooks')
      .insert({
        payment_id: payload.payment_id?.toString(),
        payment_status: payload.payment_status,
        order_id: payload.order_id,
        pay_address: payload.pay_address,
        pay_amount: payload.pay_amount,
        pay_currency: payload.pay_currency,
        actually_paid: payload.actually_paid,
        outcome_amount: payload.outcome_amount,
        outcome_currency: payload.outcome_currency,
        raw_payload: payload,
        signature_valid: isValid,
        processed_at: isValid ? new Date().toISOString() : null,
      });

    if (logError) {
      console.error('Failed to log webhook:', logError);
    }

    // Only process if signature is valid
    if (!isValid) {
      console.error('Invalid webhook signature');
      return new Response('Invalid signature', { status: 401 });
    }

    // Find the transaction by nowpayments_id
    const { data: transaction, error: txError } = await supabase
      .from('transactions')
      .select('*, wallets!inner(id, user_id, balance)')
      .eq('nowpayments_id', payload.payment_id.toString())
      .single();

    if (txError || !transaction) {
      console.error('Transaction not found:', txError);
      // Still return 200 to avoid retries for unknown payments
      return new Response('OK', { status: 200 });
    }

    // Map NowPayments status to our status
    let newStatus: string;
    switch (payload.payment_status) {
      case 'waiting':
      case 'confirming':
        newStatus = 'pending';
        break;
      case 'confirmed':
      case 'sending':
        newStatus = 'processing';
        break;
      case 'finished':
        newStatus = 'completed';
        break;
      case 'failed':
      case 'refunded':
      case 'expired':
        newStatus = 'failed';
        break;
      default:
        newStatus = 'pending';
    }

    // Update transaction status
    const { error: updateError } = await supabase
      .from('transactions')
      .update({
        status: newStatus,
        metadata: {
          ...transaction.metadata,
          actually_paid: payload.actually_paid,
          outcome_amount: payload.outcome_amount,
          nowpayments_status: payload.payment_status,
          last_updated: new Date().toISOString(),
        },
      })
      .eq('id', transaction.id);

    if (updateError) {
      console.error('Failed to update transaction:', updateError);
    }

    // If payment is completed, credit the user's wallet
    if (payload.payment_status === 'finished' && payload.actually_paid > 0) {
      const wallet = transaction.wallets;
      const newBalance = (wallet.balance || 0) + payload.outcome_amount;

      const { error: walletError } = await supabase
        .from('wallets')
        .update({ balance: newBalance })
        .eq('id', wallet.id);

      if (walletError) {
        console.error('Failed to update wallet balance:', walletError);
      } else {
        console.log(`Credited ${payload.outcome_amount} to wallet ${wallet.id}`);

        // Create position for the crypto
        const { error: positionError } = await supabase
          .from('positions')
          .insert({
            wallet_id: wallet.id,
            token: payload.pay_currency.toUpperCase(),
            qty: payload.actually_paid,
            fiat_value_at_purchase: payload.price_amount,
            lot_reference: payload.order_id,
          });

        if (positionError) {
          console.error('Failed to create position:', positionError);
        }

        // Send notification
        await supabase
          .from('notification_history')
          .insert({
            user_id: wallet.user_id,
            type: 'deposit',
            title: 'Deposit Confirmed',
            body: `Your deposit of ${payload.actually_paid} ${payload.pay_currency.toUpperCase()} has been confirmed!`,
            data: {
              transaction_id: transaction.id,
              amount: payload.actually_paid,
              currency: payload.pay_currency,
            },
          });
      }
    }

    return new Response('OK', {
      headers: { ...corsHeaders },
      status: 200,
    });
  } catch (error) {
    console.error('Webhook processing error:', error);
    return new Response('Internal error', { status: 500 });
  }
});
