import { cn } from '@/lib/utils';

const COIN_IMAGES: Record<string, string> = {
  BTC: 'https://assets.coingecko.com/coins/images/1/small/bitcoin.png',
  ETH: 'https://assets.coingecko.com/coins/images/279/small/ethereum.png',
  USDT: 'https://assets.coingecko.com/coins/images/325/small/Tether.png',
  BNB: 'https://assets.coingecko.com/coins/images/825/small/bnb-icon2_2x.png',
  SOL: 'https://assets.coingecko.com/coins/images/4128/small/solana.png',
  DOGE: 'https://assets.coingecko.com/coins/images/5/small/dogecoin.png',
  LTC: 'https://assets.coingecko.com/coins/images/2/small/litecoin.png',
  XRP: 'https://assets.coingecko.com/coins/images/44/small/xrp-symbol-white-128.png',
  MATIC: 'https://assets.coingecko.com/coins/images/4713/small/matic-token-icon.png',
  SHIB: 'https://assets.coingecko.com/coins/images/11939/small/shiba.png',
  ADA: 'https://assets.coingecko.com/coins/images/975/small/cardano.png',
  DOT: 'https://assets.coingecko.com/coins/images/12171/small/polkadot.png',
  AVAX: 'https://assets.coingecko.com/coins/images/12559/small/Avalanche_Circle_RedWhite_Trans.png',
};

interface TokenIconProps {
  symbol: string;
  icon?: string;
  color?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const sizeMap = {
  xs: 'w-5 h-5',
  sm: 'w-7 h-7',
  md: 'w-9 h-9',
  lg: 'w-11 h-11',
  xl: 'w-14 h-14',
};

const textSizeMap = {
  xs: 'text-[8px]',
  sm: 'text-[10px]',
  md: 'text-xs',
  lg: 'text-sm',
  xl: 'text-base',
};

export function TokenIcon({ symbol, icon, color, size = 'md', className }: TokenIconProps) {
  const upperSymbol = symbol.toUpperCase();
  const coinImage = COIN_IMAGES[upperSymbol];
  
  if (coinImage) {
    return (
      <div className={cn("rounded-full overflow-hidden flex-shrink-0 bg-secondary", sizeMap[size], className)}>
        <img 
          src={coinImage} 
          alt={symbol}
          className="w-full h-full object-cover"
          loading="lazy"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.style.display = 'none';
          }}
        />
      </div>
    );
  }

  return (
    <div 
      className={cn(
        "rounded-full flex items-center justify-center flex-shrink-0 bg-secondary",
        sizeMap[size],
        className
      )}
      style={color ? { backgroundColor: `${color}18`, color } : undefined}
      role="img"
      aria-label={`${symbol} icon`}
    >
      <span className={cn("font-display font-semibold", textSizeMap[size])}>
        {icon || upperSymbol.slice(0, 2)}
      </span>
    </div>
  );
}
