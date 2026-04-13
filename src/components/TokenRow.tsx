import { motion } from 'framer-motion';
import { ChevronRight, Clock } from 'lucide-react';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { VaultBadge } from '@/components/VaultBadge';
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
      whileHover={{ scale: 1.01, y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300",
        "bg-card border border-border/50 shadow-card hover:shadow-elevated hover:border-accent/20",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        className
      )}
      aria-label={`${token.name}: ${balance.toLocaleString()} ${token.symbol}, valued at $${usdValue.toLocaleString()}`}
    >
      <TokenIcon 
        symbol={token.symbol}
        icon={token.icon}
        color={token.color}
      />
      
      <div className="flex-1 text-left min-w-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-foreground">{token.symbol}</span>
          {showDaysHeld && daysHeld > 0 && (
            <VaultBadge variant="accent" size="sm" className="flex items-center gap-0.5">
              <Clock className="w-2.5 h-2.5" />
              {daysHeld}d
            </VaultBadge>
          )}
        </div>
        <span className="text-sm text-muted-foreground truncate block">{token.name}</span>
      </div>
      
      <div className="text-right flex-shrink-0">
        <div className="font-semibold tabular-nums text-foreground">
          ${usdValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className="flex items-center justify-end gap-1.5 text-sm">
          <span className="text-muted-foreground tabular-nums">
            {balance.toLocaleString(undefined, { maximumFractionDigits: 4 })}
          </span>
          <span className={cn(
            "text-xs font-medium px-1.5 py-0.5 rounded-md",
            isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
          )}>
            {isPositive ? '+' : ''}{token.change24h.toFixed(1)}%
          </span>
        </div>
      </div>
      
      <ChevronRight className="w-4 h-4 text-muted-foreground flex-shrink-0" />
    </motion.button>
  );
}

// Simple variant for market list (without position)
export function MarketTokenRow({ token, onClick, className }: { 
  token: Token; 
  onClick?: () => void;
  className?: string;
}) {
  const isPositive = token.change24h >= 0;
  
  return (
    <motion.button
      whileHover={{ scale: 1.01, y: -2 }}
      whileTap={{ scale: 0.99 }}
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-4 p-4 rounded-2xl transition-all duration-300",
        "bg-card border border-border/50 shadow-card hover:shadow-elevated hover:border-accent/20",
        "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2",
        className
      )}
      aria-label={`${token.name}: $${token.price.toLocaleString()}, ${isPositive ? 'up' : 'down'} ${Math.abs(token.change24h)}%`}
    >
      <TokenIcon 
        symbol={token.symbol}
        icon={token.icon}
        color={token.color}
      />
      
      <div className="flex-1 text-left">
        <span className="font-semibold text-foreground">{token.symbol}</span>
        <div className="text-sm text-muted-foreground">{token.name}</div>
      </div>
      
      <div className="text-right">
        <div className="font-semibold tabular-nums text-foreground">
          ${token.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
        </div>
        <div className={cn(
          "text-sm font-medium tabular-nums inline-flex items-center px-2 py-0.5 rounded-lg",
          isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
        )}>
          {isPositive ? '+' : ''}{token.change24h.toFixed(2)}%
        </div>
      </div>
      
      <ChevronRight className="w-4 h-4 text-muted-foreground" />
    </motion.button>
  );
}
