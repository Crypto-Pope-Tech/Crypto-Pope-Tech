import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Binance REST API endpoints
const BINANCE_BASE = 'https://api.binance.com';

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { action, symbol, symbols, interval, limit } = await req.json();
    const apiKey = Deno.env.get('BINANCE_API_KEY');

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (apiKey) {
      headers['X-MBX-APIKEY'] = apiKey;
    }

    let data: any;

    switch (action) {
      case 'ticker24h': {
        // Get 24h ticker for one or multiple symbols
        const url = symbol 
          ? `${BINANCE_BASE}/api/v3/ticker/24hr?symbol=${symbol}`
          : `${BINANCE_BASE}/api/v3/ticker/24hr`;
        const resp = await fetch(url, { headers });
        data = await resp.json();
        break;
      }

      case 'klines': {
        // Get candlestick/kline data
        const s = symbol || 'BTCUSDT';
        const i = interval || '1h';
        const l = limit || 100;
        const url = `${BINANCE_BASE}/api/v3/klines?symbol=${s}&interval=${i}&limit=${l}`;
        const resp = await fetch(url, { headers });
        const raw = await resp.json();
        // Transform kline data into a cleaner format
        data = raw.map((k: any[]) => ({
          openTime: k[0],
          open: parseFloat(k[1]),
          high: parseFloat(k[2]),
          low: parseFloat(k[3]),
          close: parseFloat(k[4]),
          volume: parseFloat(k[5]),
          closeTime: k[6],
        }));
        break;
      }

      case 'depth': {
        // Get order book
        const s = symbol || 'BTCUSDT';
        const l = limit || 20;
        const url = `${BINANCE_BASE}/api/v3/depth?symbol=${s}&limit=${l}`;
        const resp = await fetch(url, { headers });
        data = await resp.json();
        break;
      }

      case 'trades': {
        // Get recent trades
        const s = symbol || 'BTCUSDT';
        const l = limit || 50;
        const url = `${BINANCE_BASE}/api/v3/trades?symbol=${s}&limit=${l}`;
        const resp = await fetch(url, { headers });
        data = await resp.json();
        break;
      }

      case 'price': {
        // Get current price
        const url = symbol
          ? `${BINANCE_BASE}/api/v3/ticker/price?symbol=${symbol}`
          : `${BINANCE_BASE}/api/v3/ticker/price`;
        const resp = await fetch(url, { headers });
        data = await resp.json();
        break;
      }

      default:
        return new Response(
          JSON.stringify({ error: 'Invalid action. Use: ticker24h, klines, depth, trades, price' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
    }

    return new Response(
      JSON.stringify(data),
      { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Binance market data error:', error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : 'Unknown error' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
