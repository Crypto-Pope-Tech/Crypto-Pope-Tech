import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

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
  'SHIB': 'shiba-inu',
};

async function fetchPricesFromCoinGecko(tokens: string[]): Promise<Record<string, { price: number; change24h: number }>> {
  const ids = tokens
    .map(t => TOKEN_IDS[t.toUpperCase()])
    .filter(Boolean)
    .join(',');

  if (!ids) return {};

  const apiKey = Deno.env.get('COINGECKO_API_KEY');
  
  // Use pro API if key available, otherwise free API
  const baseUrl = apiKey 
    ? 'https://pro-api.coingecko.com/api/v3'
    : 'https://api.coingecko.com/api/v3';
  
  const url = `${baseUrl}/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`;
  
  console.log('Fetching prices from CoinGecko');
  
  const headers: Record<string, string> = { 'Accept': 'application/json' };
  if (apiKey) {
    headers['x-cg-demo-api-key'] = apiKey;
  }

  // Retry with exponential backoff
  let lastError: Error | null = null;
  for (let attempt = 0; attempt < 3; attempt++) {
    if (attempt > 0) {
      const delay = Math.pow(2, attempt) * 1000 + Math.random() * 1000;
      console.log(`Retry attempt ${attempt + 1}, waiting ${delay}ms`);
      await new Promise(r => setTimeout(r, delay));
    }
    
    try {
      const response = await fetch(url, { headers });
      
      if (response.status === 429) {
        console.warn('CoinGecko rate limited (429), will retry...');
        lastError = new Error('Rate limited');
        continue;
      }
      
      if (!response.ok) {
        lastError = new Error(`CoinGecko API error: ${response.status}`);
        continue;
      }

      const data = await response.json();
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
    } catch (e) {
      lastError = e instanceof Error ? e : new Error(String(e));
    }
  }

  console.error('All CoinGecko attempts failed:', lastError?.message);
  return {};
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Check if prices are stale (older than 2 minutes)
    const { data: latestPrice } = await supabase
      .from('price_cache')
      .select('price_ts')
      .order('price_ts', { ascending: false })
      .limit(1)
      .single();

    if (latestPrice) {
      const lastUpdate = new Date(latestPrice.price_ts);
      const ageMs = Date.now() - lastUpdate.getTime();
      if (ageMs < 120000) { // Less than 2 minutes old
        console.log(`[Price Scheduler] Prices are fresh (${Math.round(ageMs/1000)}s old), skipping update`);
        
        // Return cached prices
        const { data: cachedPrices } = await supabase
          .from('price_cache')
          .select('token, price_usd, change_24h');
        
        return new Response(
          JSON.stringify({
            success: true,
            cached: true,
            prices: cachedPrices || [],
            timestamp: latestPrice.price_ts,
            message: 'Returning cached prices',
          }),
          { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    const tokensToUpdate = Object.keys(TOKEN_IDS);
    console.log(`[Price Scheduler] Updating prices for ${tokensToUpdate.length} tokens`);

    const prices = await fetchPricesFromCoinGecko(tokensToUpdate);
    
    // If API failed, return cached data
    if (Object.keys(prices).length === 0) {
      console.warn('[Price Scheduler] No prices fetched, returning cached data');
      const { data: cachedPrices } = await supabase
        .from('price_cache')
        .select('token, price_usd, change_24h');
      
      return new Response(
        JSON.stringify({
          success: true,
          cached: true,
          prices: cachedPrices || [],
          message: 'API unavailable, returning cached prices',
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const updated: string[] = [];
    const errors: string[] = [];
    const now = new Date().toISOString();

    for (const [token, priceData] of Object.entries(prices)) {
      const { error } = await supabase
        .from('price_cache')
        .upsert({
          token,
          price_usd: priceData.price,
          change_24h: priceData.change24h,
          price_ts: now,
        }, { onConflict: 'token' });

      if (error) {
        errors.push(token);
      } else {
        updated.push(token);
      }
    }

    // Update USD values in balances
    for (const [token, priceData] of Object.entries(prices)) {
      const { data: balances } = await supabase
        .from('balances')
        .select('id, amount')
        .eq('token', token);

      if (balances) {
        for (const balance of balances) {
          await supabase
            .from('balances')
            .update({
              usd_value: (balance.amount || 0) * priceData.price,
              last_updated: now,
            })
            .eq('id', balance.id);
        }
      }
    }

    console.log(`[Price Scheduler] Updated ${updated.length} tokens, ${errors.length} errors`);

    return new Response(
      JSON.stringify({
        success: true,
        updated,
        errors,
        timestamp: now,
        message: `Price feed updated: ${updated.length} tokens refreshed`,
      }),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('[Price Scheduler] Error:', error);
    const message = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: message }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
