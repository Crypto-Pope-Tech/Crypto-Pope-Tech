import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version',
};

const BINANCE_BASE = 'https://api.binance.com';

async function createSignature(queryString: string, secretKey: string): Promise<string> {
  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secretKey), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']
  );
  const sig = await crypto.subtle.sign('HMAC', key, encoder.encode(queryString));
  return Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
}

async function binanceSignedRequest(
  endpoint: string, 
  params: Record<string, string>, 
  apiKey: string, 
  secretKey: string,
  method: string = 'POST'
): Promise<any> {
  params.timestamp = Date.now().toString();
  params.recvWindow = '5000';
  
  const queryString = Object.entries(params).map(([k, v]) => `${k}=${v}`).join('&');
  const signature = await createSignature(queryString, secretKey);
  const url = `${BINANCE_BASE}${endpoint}?${queryString}&signature=${signature}`;
  
  const resp = await fetch(url, {
    method,
    headers: {
      'X-MBX-APIKEY': apiKey,
      'Content-Type': 'application/json',
    },
  });
  
  return resp.json();
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const apiKey = Deno.env.get('BINANCE_API_KEY');
    const secretKey = Deno.env.get('BINANCE_SECRET_KEY');

    if (!apiKey || !secretKey) {
      return new Response(
        JSON.stringify({ error: 'Binance API credentials not configured' }),
        { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const { action, strategy, symbol, side, quantity, price, userId } = await req.json();

    switch (action) {
      case 'place_order': {
        const params: Record<string, string> = {
          symbol: symbol || 'BTCUSDT',
          side: side || 'BUY',
          type: price ? 'LIMIT' : 'MARKET',
          quantity: quantity.toString(),
        };
        if (price) {
          params.price = price.toString();
          params.timeInForce = 'GTC';
        }
        
        const result = await binanceSignedRequest('/api/v3/order', params, apiKey, secretKey);
        
        if (userId && result.orderId) {
          const { data: wallet } = await supabase
            .from('wallets')
            .select('id')
            .eq('user_id', userId)
            .single();
          
          if (wallet) {
            await supabase.from('transactions').insert({
              wallet_id: wallet.id,
              type: 'trade',
              token: symbol?.replace('USDT', '') || 'BTC',
              amount: parseFloat(quantity),
              status: 'completed',
              metadata: {
                orderId: result.orderId,
                side,
                strategy: strategy || 'manual',
                binanceResponse: result,
              },
            });
          }
        }
        
        return new Response(
          JSON.stringify({ success: true, order: result }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'dca_execute': {
        const params: Record<string, string> = {
          symbol: symbol || 'BTCUSDT',
          side: 'BUY',
          type: 'MARKET',
          quoteOrderQty: quantity.toString(),
        };
        
        const result = await binanceSignedRequest('/api/v3/order', params, apiKey, secretKey);
        
        return new Response(
          JSON.stringify({ success: true, strategy: 'DCA', order: result }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'grid_setup': {
        const { lowerPrice, upperPrice, grids } = await req.json();
        const gridCount = grids || 5;
        const priceStep = (upperPrice - lowerPrice) / gridCount;
        const orders = [];
        
        for (let i = 0; i <= gridCount; i++) {
          const gridPrice = (lowerPrice + priceStep * i).toFixed(2);
          const gridSide = i < gridCount / 2 ? 'BUY' : 'SELL';
          
          const params: Record<string, string> = {
            symbol: symbol || 'BTCUSDT',
            side: gridSide,
            type: 'LIMIT',
            quantity: quantity.toString(),
            price: gridPrice,
            timeInForce: 'GTC',
          };
          
          try {
            const result = await binanceSignedRequest('/api/v3/order', params, apiKey, secretKey);
            orders.push({ price: gridPrice, side: gridSide, orderId: result.orderId, status: 'placed' });
          } catch (e) {
            orders.push({ price: gridPrice, side: gridSide, status: 'failed', error: (e as Error).message });
          }
        }
        
        return new Response(
          JSON.stringify({ success: true, strategy: 'GRID', orders }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'account_info': {
        const result = await binanceSignedRequest('/api/v3/account', {}, apiKey, secretKey, 'GET');
        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      case 'open_orders': {
        const params: Record<string, string> = {};
        if (symbol) params.symbol = symbol;
        const result = await binanceSignedRequest('/api/v3/openOrders', params, apiKey, secretKey, 'GET');
        return new Response(
          JSON.stringify(result),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

  } catch (error) {
    console.error('Trading bot error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
