const COINGECKO_API = 'https://api.coingecko.com/api/v3';
const MARKET_CACHE_PREFIX = 'cryptopope_market_assets_v3_';
const CHART_CACHE_PREFIX = 'cryptopope_market_chart_v2_';
const CACHE_TTL = 120_000;
const CHART_CACHE_TTL = 300_000;

export const TOKEN_IDS: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', USDT: 'tether', USDC: 'usd-coin', BNB: 'binancecoin',
  XRP: 'ripple', SOL: 'solana', ADA: 'cardano', DOGE: 'dogecoin', AVAX: 'avalanche-2',
  DOT: 'polkadot', MATIC: 'matic-network', LINK: 'chainlink', LTC: 'litecoin', UNI: 'uniswap',
  SHIB: 'shiba-inu', TRX: 'tron', ATOM: 'cosmos', NEAR: 'near', APT: 'aptos', ARB: 'arbitrum',
  OP: 'optimism', DAI: 'dai', WBTC: 'wrapped-bitcoin', FIL: 'filecoin', XLM: 'stellar',
};

export const TOKEN_NAMES: Record<string, string> = {
  BTC: 'Bitcoin', ETH: 'Ethereum', USDT: 'Tether', USDC: 'USD Coin', BNB: 'BNB', XRP: 'XRP',
  SOL: 'Solana', ADA: 'Cardano', DOGE: 'Dogecoin', AVAX: 'Avalanche', DOT: 'Polkadot',
  MATIC: 'Polygon', LINK: 'Chainlink', LTC: 'Litecoin', UNI: 'Uniswap', SHIB: 'Shiba Inu',
};

export interface MarketAsset {
  id: string;
  symbol: string;
  name: string;
  image: string;
  price: number;
  change24h: number;
  sparkline: number[];
  marketCap?: number;
  volume24h?: number;
  high24h?: number;
  low24h?: number;
  rank?: number;
}

const marketRequests = new Map<string, Promise<MarketAsset[]>>();
const readCache = <T,>(key: string, ttl: number): T | null => {
  if (typeof window === 'undefined') return null;
  try {
    const cached = JSON.parse(localStorage.getItem(key) || 'null');
    if (!cached || Date.now() - cached.timestamp > ttl) return null;
    return cached.data as T;
  } catch {
    return null;
  }
};

const writeCache = (key: string, data: unknown) => {
  if (typeof window === 'undefined') return;
  try { localStorage.setItem(key, JSON.stringify({ timestamp: Date.now(), data })); } catch { /* ignore */ }
};

export const logoCacheKey = (symbol: string) => `cryptopope_logo_${symbol.toUpperCase()}`;
export const cacheTokenLogo = (symbol: string, url: string) => writeCache(logoCacheKey(symbol), url);
export const getCachedTokenLogo = (symbol: string) => readCache<string>(logoCacheKey(symbol), 7 * 24 * 60 * 60 * 1000);

export async function fetchMarketAssets(symbols = Object.keys(TOKEN_IDS)): Promise<MarketAsset[]> {
  const normalizedSymbols = [...new Set(symbols.map((symbol) => symbol.toUpperCase()).filter((symbol) => TOKEN_IDS[symbol]))].sort();
  const cacheKey = `${MARKET_CACHE_PREFIX}${normalizedSymbols.join('_')}`;
  const cached = readCache<MarketAsset[]>(cacheKey, CACHE_TTL);
  if (cached?.length) return cached;
  const pendingRequest = marketRequests.get(cacheKey);
  if (pendingRequest) return pendingRequest;

  const request = (async () => {
    const ids = normalizedSymbols.map((symbol) => TOKEN_IDS[symbol]).join(',');
    const url = `${COINGECKO_API}/coins/markets?vs_currency=usd&ids=${ids}&order=market_cap_desc&per_page=80&page=1&sparkline=true&price_change_percentage=24h`;
    const response = await fetch(url, { headers: { accept: 'application/json' } });
    if (!response.ok) throw new Error('Market data unavailable');
    const rows = await response.json();
    const assets: MarketAsset[] = rows.map((row: any) => {
      const symbol = String(row.symbol || '').toUpperCase();
      if (row.image) cacheTokenLogo(symbol, row.image);
      return {
        id: row.id,
        symbol,
        name: row.name,
        image: row.image,
        price: Number(row.current_price) || 0,
        change24h: Number(row.price_change_percentage_24h) || 0,
        sparkline: (row.sparkline_in_7d?.price || []).map(Number).filter(Number.isFinite),
        marketCap: Number(row.market_cap) || undefined,
        volume24h: Number(row.total_volume) || undefined,
        high24h: Number(row.high_24h) || undefined,
        low24h: Number(row.low_24h) || undefined,
        rank: Number(row.market_cap_rank) || undefined,
      };
    });
    writeCache(cacheKey, assets);
    return assets;
  })().finally(() => { marketRequests.delete(cacheKey); });

  marketRequests.set(cacheKey, request);
  return request;
}

export async function fetchTokenHistory(symbol: string, days = 7): Promise<number[]> {
  const key = `${CHART_CACHE_PREFIX}${symbol.toUpperCase()}_${days}`;
  const cached = readCache<number[]>(key, CHART_CACHE_TTL);
  if (cached?.length) return cached;

  const id = TOKEN_IDS[symbol.toUpperCase()];
  if (!id) return [];
  const response = await fetch(`${COINGECKO_API}/coins/${id}/market_chart?vs_currency=usd&days=${days}`);
  if (!response.ok) return [];
  const data = await response.json();
  const prices = (data.prices || []).map((point: [number, number]) => Number(point[1])).filter(Number.isFinite);
  writeCache(key, prices);
  return prices;
}
