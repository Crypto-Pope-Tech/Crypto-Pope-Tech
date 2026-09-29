import { useCallback, useEffect, useState } from 'react';

const WATCHLIST_KEY = 'cryptopope_token_watchlist_v1';
const DEFAULT_WATCHLIST = ['BTC', 'ETH', 'SOL'];

export function useWatchlist() {
  const [watchlist, setWatchlist] = useState<string[]>(DEFAULT_WATCHLIST);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(WATCHLIST_KEY) || 'null');
      if (Array.isArray(saved) && saved.length) setWatchlist(saved.map((s) => String(s).toUpperCase()));
    } catch { /* ignore */ }
  }, []);

  const persist = useCallback((next: string[]) => {
    setWatchlist(next);
    try { localStorage.setItem(WATCHLIST_KEY, JSON.stringify(next)); } catch { /* ignore */ }
  }, []);

  const isFavorite = useCallback((symbol: string) => watchlist.includes(symbol.toUpperCase()), [watchlist]);
  const toggleFavorite = useCallback((symbol: string) => {
    const key = symbol.toUpperCase();
    persist(watchlist.includes(key) ? watchlist.filter((s) => s !== key) : [...watchlist, key]);
  }, [persist, watchlist]);

  return { watchlist, isFavorite, toggleFavorite };
}
