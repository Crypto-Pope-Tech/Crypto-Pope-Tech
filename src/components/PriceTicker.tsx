import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';

interface TickerPrice {
  symbol: string;
  price: number;
  change24h: number;
}

const TICKER_TOKENS = ['BTC', 'ETH', 'SOL', 'USDC'];

export function PriceTicker() {
  const [prices, setPrices] = useState<TickerPrice[]>([
    { symbol: 'BTC', price: 43250, change24h: 2.34 },
    { symbol: 'ETH', price: 2280, change24h: -1.12 },
    { symbol: 'SOL', price: 98.75, change24h: 5.67 },
    { symbol: 'USDC', price: 1.00, change24h: 0.01 },
  ]);

  useEffect(() => {
    // Fetch initial prices from cache
    const fetchPrices = async () => {
      const { data } = await supabase
        .from('price_cache')
        .select('token, price_usd, change_24h')
        .in('token', TICKER_TOKENS.map(t => t.toLowerCase()));
      
      if (data && data.length > 0) {
        setPrices(data.map(d => ({
          symbol: d.token.toUpperCase(),
          price: Number(d.price_usd),
          change24h: Number(d.change_24h) || 0,
        })));
      }
    };

    fetchPrices();

    // Subscribe to real-time updates
    const channel = supabase
      .channel('ticker-prices')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'price_cache',
        },
        (payload) => {
          const newData = payload.new as { token: string; price_usd: number; change_24h: number };
          if (newData && TICKER_TOKENS.includes(newData.token.toUpperCase())) {
            setPrices(prev => prev.map(p => 
              p.symbol.toLowerCase() === newData.token.toLowerCase()
                ? { ...p, price: Number(newData.price_usd), change24h: Number(newData.change_24h) || 0 }
                : p
            ));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const formatPrice = (price: number) => {
    if (price >= 1000) return `$${(price / 1000).toFixed(1)}K`;
    if (price >= 1) return `$${price.toFixed(2)}`;
    return `$${price.toFixed(4)}`;
  };

  return (
    <div className="bg-card/50 backdrop-blur-sm border-b border-border/30">
      <div className="flex items-center overflow-x-auto scrollbar-hide">
        <div className="flex animate-ticker">
          {[...prices, ...prices].map((item, index) => {
            const isPositive = item.change24h >= 0;
            
            return (
              <div
                key={`${item.symbol}-${index}`}
                className="flex items-center gap-2 px-4 py-2 border-r border-border/20 min-w-max"
              >
                <span className="font-semibold text-sm">{item.symbol}</span>
                <AnimatePresence mode="wait">
                  <motion.span
                    key={item.price}
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="text-sm tabular-nums"
                  >
                    {formatPrice(item.price)}
                  </motion.span>
                </AnimatePresence>
                <span className={cn(
                  "flex items-center gap-0.5 text-xs font-medium",
                  isPositive ? "text-success" : "text-destructive"
                )}>
                  {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                  {isPositive ? '+' : ''}{item.change24h.toFixed(2)}%
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
