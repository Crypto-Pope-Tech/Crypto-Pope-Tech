import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Flame } from 'lucide-react';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { cn } from '@/lib/utils';
import type { Token } from '@/lib/supabaseApi';

interface TrendingTokensProps {
  tokens: Token[];
  onTokenClick?: (token: Token) => void;
  className?: string;
}

export function TrendingTokens({ tokens, onTokenClick, className }: TrendingTokensProps) {
  // Sort by absolute change to show most volatile/trending
  const trending = [...tokens]
    .sort((a, b) => Math.abs(b.change24h) - Math.abs(a.change24h))
    .slice(0, 5);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn("bg-card rounded-xl p-4 border border-border/50", className)}
    >
      <div className="flex items-center gap-2 mb-3">
        <Flame className="w-4 h-4 text-warning" />
        <h4 className="text-sm font-medium text-muted-foreground">Trending Now</h4>
      </div>
      
      <div className="space-y-2.5">
        {trending.map((token, index) => {
          const isPositive = token.change24h >= 0;
          
          return (
            <motion.button
              key={token.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              onClick={() => onTokenClick?.(token)}
              className="w-full flex items-center gap-3 p-2 rounded-lg hover:bg-secondary/50 transition-colors"
            >
              <span className="text-xs font-medium text-muted-foreground w-4">
                {index + 1}
              </span>
              
              <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="sm" />
              
              <div className="flex-1 text-left">
                <p className="font-medium text-sm">{token.symbol}</p>
                <p className="text-xs text-muted-foreground">
                  ${token.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </p>
              </div>
              
              <div className={cn(
                "flex items-center gap-1 text-sm font-medium tabular-nums",
                isPositive ? "text-success" : "text-destructive"
              )}>
                {isPositive ? (
                  <TrendingUp className="w-3.5 h-3.5" />
                ) : (
                  <TrendingDown className="w-3.5 h-3.5" />
                )}
                {isPositive ? '+' : ''}{token.change24h.toFixed(2)}%
              </div>
            </motion.button>
          );
        })}
      </div>
    </motion.div>
  );
}
