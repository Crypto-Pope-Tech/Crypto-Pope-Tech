import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Star, TrendingUp, TrendingDown, Activity, BarChart3 } from 'lucide-react';
import { CryptoIcon } from '@/components/CryptoIcon';
import { PriceChart } from '@/components/PriceChart';
import type { Token, Transaction } from '@/lib/supabaseApi';
import { fetchMarketAssets } from '@/lib/marketData';
import { cn } from '@/lib/utils';

interface TokenDetailsModalProps {
  token: Token | null;
  transactions?: Transaction[];
  isFavorite?: boolean;
  onToggleFavorite?: (symbol: string) => void;
  onClose: () => void;
}

const money = (value = 0) => value >= 1_000_000_000 ? `$${(value / 1_000_000_000).toFixed(2)}B` : value >= 1_000_000 ? `$${(value / 1_000_000).toFixed(2)}M` : `$${value.toLocaleString()}`;

export function TokenDetailsModal({ token, transactions = [], isFavorite, onToggleFavorite, onClose }: TokenDetailsModalProps) {
  const [market, setMarket] = useState<any>(null);

  useEffect(() => {
    if (!token) return;
    fetchMarketAssets([token.symbol]).then((assets) => setMarket(assets.find((a) => a.symbol === token.symbol.toUpperCase()) || null)).catch(() => setMarket(null));
  }, [token]);

  if (!token) return null;
  const current = market || token;
  const positive = current.change24h >= 0;
  const recent = transactions.filter((tx) => tx.token.toLowerCase() === token.symbol.toLowerCase()).slice(0, 4);

  return (
    <AnimatePresence>
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-background/70 backdrop-blur-xl" onClick={onClose} />
      <motion.section
        initial={{ opacity: 0, y: '100%' }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: '100%' }}
        transition={{ type: 'spring', damping: 32, stiffness: 320 }}
        className="fixed inset-x-0 bottom-0 top-10 z-50 overflow-y-auto rounded-t-[28px] border border-border/50 bg-background shadow-2xl"
      >
        <div className="sticky top-0 z-10 border-b border-border/40 bg-background/90 px-4 py-3 backdrop-blur-xl">
          <div className="mx-auto h-1 w-10 rounded-full bg-muted mb-3" />
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CryptoIcon symbol={token.symbol} imageUrl={current.image} size="lg" />
              <div>
                <h2 className="font-display text-xl font-semibold">{token.name}</h2>
                <p className="font-mono text-xs text-muted-foreground">{token.symbol}/USD</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => onToggleFavorite?.(token.symbol)} className="h-10 w-10 rounded-full border border-border/50 bg-secondary text-foreground shadow-card">
                <Star className={cn('mx-auto h-4 w-4', isFavorite && 'fill-current')} />
              </button>
              <button onClick={onClose} className="h-10 w-10 rounded-full border border-border/50 bg-secondary"><X className="mx-auto h-4 w-4" /></button>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-lg space-y-4 p-4 pb-10">
          <PriceChart symbol={token.symbol} name={token.name} imageUrl={current.image} price={current.price} change24h={current.change24h} data={current.sparkline || token.sparkline} />

          <div className="grid grid-cols-2 gap-3">
            {[['Market Cap', money(current.marketCap)], ['24h Volume', money(current.volume24h)], ['24h High', `$${Number(current.high24h || current.price).toLocaleString()}`], ['24h Low', `$${Number(current.low24h || current.price).toLocaleString()}`]].map(([label, value]) => (
              <div key={label} className="rounded-2xl border border-border/50 bg-card p-4 shadow-card">
                <p className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</p>
                <p className="mt-1 font-display text-lg font-semibold tabular-nums">{value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-border/50 bg-card p-4 shadow-card">
            <div className="mb-3 flex items-center gap-2">
              <Activity className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-semibold">Recent activity</h3>
            </div>
            {recent.length ? recent.map((tx) => (
              <div key={tx.id} className="flex items-center justify-between border-t border-border/30 py-3 first:border-t-0">
                <div><p className="text-sm font-medium capitalize">{tx.type}</p><p className="text-xs text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p></div>
                <p className="font-mono text-sm">{tx.amount.toFixed(4)} {token.symbol}</p>
              </div>
            )) : (
              <div className="flex items-center gap-3 rounded-xl bg-secondary/60 p-3 text-sm text-muted-foreground"><BarChart3 className="h-4 w-4" /> No recent wallet activity for this asset.</div>
            )}
          </div>
        </div>
      </motion.section>
    </AnimatePresence>
  );
}
