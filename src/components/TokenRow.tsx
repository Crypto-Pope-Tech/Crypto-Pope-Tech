import { motion } from 'framer-motion';
import { ChevronRight, Clock } from 'lucide-react';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { VaultBadge } from '@/components/VaultBadge';
import { Sparkline } from '@/components/Sparkline';
import { cn } from '@/lib/utils';
import type { Token } from '@/lib/supabaseApi';

interface TokenRowProps {
  token: Token;
  balance?: number;
  daysHeld?: number;
  onClick?: () => void;
  showDaysHeld?: boolean;
  className?: string;
}

export function TokenRow({ token, balance = 0, daysHeld = 0, onClick, showDaysHeld = true, className }: TokenRowProps) {
  const usdValue = balance * token.price;
  const isPositive = token.change24h >= 0;
  
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 py-3.5 px-1 transition-all duration-200 border-b border-border/40 last:border-0",
        className
      )}
    >
      <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} />
      
      <div className="flex-1 text-left min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-medium text-sm">{token.name}</span>
          {showDaysHeld && daysHeld > 0 && (
            <VaultBadge variant="accent" size="sm" className="flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" />
              {daysHeld}d
            </VaultBadge>
          )}
        </div>
        <span className="text-xs text-muted-foreground font-mono">{token.symbol} · {balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
      </div>

      <div className="w-14 h-7 mr-1">
        <Sparkline data={token.sparkline} width={56} height={28} color={isPositive ? 'hsl(152,60%,48%)' : 'hsl(348,90%,50%)'} />
      </div>
      
      <div className="text-right flex-shrink-0">
        <div className="font-display font-semibold text-sm tabular-nums">
          ${usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className={cn(
          "text-xs font-medium tabular-nums",
          isPositive ? "text-success" : "text-destructive"
        )}>
          {isPositive ? '+' : ''}{token.change24h.toFixed(1)}%
        </div>
      </div>
    </motion.button>
  );
}

export function MarketTokenRow({ token, onClick, className }: { 
  token: Token; 
  onClick?: () => void;
  className?: string;
}) {
  const isPositive = token.change24h >= 0;
  
  return (
    <motion.button
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 py-3.5 px-1 transition-all duration-200 border-b border-border/40 last:border-0",
        className
      )}
    >
      <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} />
      
      <div className="flex-1 text-left">
        <span className="font-medium text-sm">{token.name}</span>
        <div className="text-xs text-muted-foreground font-mono">{token.symbol}</div>
      </div>

      <div className="w-16 h-7 mr-1">
        <Sparkline data={token.sparkline} width={64} height={28} color={isPositive ? 'hsl(152,60%,48%)' : 'hsl(348,90%,50%)'} />
      </div>
      
      <div className="text-right">
        <div className="font-display font-medium text-sm tabular-nums">
          ${token.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className={cn(
          "text-xs font-medium tabular-nums",
          isPositive ? "text-success" : "text-destructive"
        )}>
          {isPositive ? '+' : ''}{token.change24h.toFixed(2)}%
        </div>
      </div>
    </motion.button>
  );
}
