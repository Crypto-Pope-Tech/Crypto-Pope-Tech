import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Token mapping for CoinGecko API
const TOKEN_IDS: Record<string, string> = {
  'BTC': 'bitcoin',
  'ETH': 'ethereum',
  'USDC': 'usd-coin',
  'USDT': 'tether',
  'SOL': 'solana',
  'XRP': 'ripple',
  'BNB': 'binancecoin',
  'ADA': 'cardano',
  'DOGE': 'dogecoin',
  'MATIC': 'matic-network',
  'DOT': 'polkadot',
  'LTC': 'litecoin',
  'AVAX': 'avalanche-2',
  'LINK': 'chainlink',
  'UNI': 'uniswap',
};

async function fetchPricesFromCoinGecko(tokens: string[], apiKey?: string): Promise<Record<string, { price: number; change24h: number }>> {
  const ids = tokens
    .map(t => TOKEN_IDS[t.toUpperCase()])
    .filter(Boolean)
    .join(',');

  if (!ids) {
    console.log('No valid token IDs to fetch');
    return {};
  }

  const url = `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  
  const headers: Record<string, string> = {
    'Accept': 'application/json',
  };
  
  if (apiKey) {
    headers['x-cg-demo-api-key'] = apiKey;
  }

  console.log('Fetching prices from CoinGecko:', url);
  
  const response = await fetch(url, { headers });
  
  if (!response.ok) {
    throw new Error(`CoinGecko API error: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  console.log('CoinGecko response:', JSON.stringify(data));

  const result: Record<string, { price: number; change24h: number }> = {};
  
  for (const [token, cgId] of Object.entries(TOKEN_IDS)) {
    if (data[cgId]) {
      result[token] = {
        price: data[cgId].usd || 0,
        change24h: data[cgId].usd_24h_change || 0,
      };
    }
  }

  return result;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const coinGeckoApiKey = Deno.env.get('COINGECKO_API_KEY');

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get list of tokens to update (from request or default list)
    let tokensToUpdate = Object.keys(TOKEN_IDS);
    
    try {
      const body = await req.json();
      if (body.tokens && Array.isArray(body.tokens)) {
        tokensToUpdate = body.tokens;
      }
    } catch {
      // No body or invalid JSON, use default tokens
    }

    console.log('Updating prices for tokens:', tokensToUpdate);

    // Fetch prices from CoinGecko
    const prices = await fetchPricesFromCoinGecko(tokensToUpdate, coinGeckoApiKey);
    
    const updated: string[] = [];
    const errors: string[] = [];

    // Update price_cache table
    for (const [token, priceData] of Object.entries(prices)) {
      const { error } = await supabase
        .from('price_cache')
        .upsert({
          token,
          price_usd: priceData.price,
          change_24h: priceData.change24h,
          price_ts: new Date().toISOString(),
        }, {
          onConflict: 'token',
        });

      if (error) {
        console.error(`Error updating ${token}:`, error);
        errors.push(token);
      } else {
        updated.push(token);
      }
    }

    // Also update USD values in balances table
    for (const [token, priceData] of Object.entries(prices)) {
      const { error } = await supabase
        .from('balances')
        .update({
          usd_value: supabase.rpc('update_usd_value', { 
            _token: token, 
            _price: priceData.price 
          }),
          last_updated: new Date().toISOString(),
        })
        .eq('token', token);

      if (error) {
        // This is expected to fail if RPC doesn't exist, we'll do it manually
        const { data: balances } = await supabase
          .from('balances')
          .select('id, amount')
          .eq('token', token);

        if (balances) {
          for (const balance of balances) {
            await supabase
              .from('balances')
              .update({
                usd_value: balance.amount * priceData.price,
                last_updated: new Date().toISOString(),
              })
              .eq('id', balance.id);
          }
        }
      }
    }

    console.log(`Price update complete. Updated: ${updated.length}, Errors: ${errors.length}`);

    return new Response(JSON.stringify({
      success: true,
      updated,
      errors,
      timestamp: new Date().toISOString(),
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error: unknown) {
    console.error('Error updating prices:', error);
    return new Response(JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
