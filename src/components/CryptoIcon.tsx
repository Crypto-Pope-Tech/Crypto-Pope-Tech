import { cn } from '@/lib/utils';

interface CryptoIconProps {
  symbol: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const cryptoColors: Record<string, { bg: string; fg: string }> = {
  btc: { bg: '#F7931A', fg: '#FFFFFF' },
  eth: { bg: '#627EEA', fg: '#FFFFFF' },
  usdt: { bg: '#26A17B', fg: '#FFFFFF' },
  usdc: { bg: '#2775CA', fg: '#FFFFFF' },
  bnb: { bg: '#F3BA2F', fg: '#1E2026' },
  sol: { bg: '#9945FF', fg: '#FFFFFF' },
  xrp: { bg: '#23292F', fg: '#FFFFFF' },
  ada: { bg: '#0033AD', fg: '#FFFFFF' },
  doge: { bg: '#C2A633', fg: '#FFFFFF' },
  dot: { bg: '#E6007A', fg: '#FFFFFF' },
  avax: { bg: '#E84142', fg: '#FFFFFF' },
  matic: { bg: '#8247E5', fg: '#FFFFFF' },
  link: { bg: '#2A5ADA', fg: '#FFFFFF' },
  uni: { bg: '#FF007A', fg: '#FFFFFF' },
  ltc: { bg: '#BFBBBB', fg: '#345D9D' },
  atom: { bg: '#2E3148', fg: '#FFFFFF' },
  near: { bg: '#00C08B', fg: '#FFFFFF' },
  apt: { bg: '#000000', fg: '#FFFFFF' },
  arb: { bg: '#28A0F0', fg: '#FFFFFF' },
  op: { bg: '#FF0420', fg: '#FFFFFF' },
};

const cryptoSymbols: Record<string, string> = {
  btc: '₿',
  eth: 'Ξ',
  usdt: '₮',
  usdc: '$',
  bnb: 'B',
  sol: '◎',
  xrp: '✕',
  ada: '₳',
  doge: 'Ð',
  dot: '●',
  avax: 'A',
  matic: 'M',
  link: '⬡',
  uni: '🦄',
  ltc: 'Ł',
  atom: '⚛',
  near: 'Ⓝ',
  apt: 'A',
  arb: 'A',
  op: 'O',
};

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

export function CryptoIcon({ symbol, size = 'md', className }: CryptoIconProps) {
  const key = symbol.toLowerCase();
  const colors = cryptoColors[key] || { bg: 'hsl(var(--accent))', fg: '#FFFFFF' };
  const displaySymbol = cryptoSymbols[key] || symbol.substring(0, 2).toUpperCase();

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold shadow-sm select-none flex-shrink-0",
        sizeClasses[size],
        className
      )}
      style={{
        background: `linear-gradient(135deg, ${colors.bg}, ${colors.bg}dd)`,
        color: colors.fg,
        boxShadow: `0 2px 8px ${colors.bg}40`,
      }}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {displaySymbol}
    </div>
  );
}
