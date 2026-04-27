import { useEffect, useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import { getCachedTokenLogo, cacheTokenLogo } from '@/lib/marketData';

interface CryptoIconProps {
  symbol: string;
  imageUrl?: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

const brandColors: Record<string, string> = {
  BTC: 'F7931A', ETH: '627EEA', USDT: '26A17B', USDC: '2775CA', BNB: 'F0B90B', SOL: '9945FF',
  XRP: '23292F', ADA: '0033AD', DOGE: 'C2A633', DOT: 'E6007A', AVAX: 'E84142', MATIC: '8247E5',
  LINK: '2A5ADA', UNI: 'FF007A', LTC: '345D9D', ATOM: '2E3148', NEAR: '00C08B', APT: '111111',
  ARB: '28A0F0', OP: 'FF0420', SHIB: 'FFA409', TRX: 'EF0027', XLM: '7D00FF', FIL: '0090FF',
};

const simpleIconSlugs: Record<string, string> = {
  BTC: 'bitcoin', ETH: 'ethereum', USDT: 'tether', USDC: 'circle', BNB: 'binance', SOL: 'solana',
  XRP: 'ripple', ADA: 'cardano', DOGE: 'dogecoin', DOT: 'polkadot', AVAX: 'avalanche', MATIC: 'polygon',
  LINK: 'chainlink', UNI: 'uniswap', LTC: 'litecoin', ATOM: 'cosmos', NEAR: 'near', APT: 'aptos',
  ARB: 'arbitrum', OP: 'optimism', SHIB: 'shibainu', TRX: 'tron', XLM: 'stellar', FIL: 'filecoin',
};

const sizeMap = {
  xs: { box: 'w-6 h-6', img: 'w-5 h-5', text: 'text-[9px]' },
  sm: { box: 'w-8 h-8', img: 'w-7 h-7', text: 'text-[10px]' },
  md: { box: 'w-10 h-10', img: 'w-9 h-9', text: 'text-xs' },
  lg: { box: 'w-14 h-14', img: 'w-12 h-12', text: 'text-sm' },
  xl: { box: 'w-20 h-20', img: 'w-[72px] h-[72px]', text: 'text-lg' },
};

export function CryptoIcon({ symbol, imageUrl, size = 'md', className }: CryptoIconProps) {
  const key = symbol.toUpperCase();
  const dims = sizeMap[size];
  const [stage, setStage] = useState(0);

  const urls = useMemo(() => {
    const cached = getCachedTokenLogo(key);
    const cryptoIcons = `https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/${key.toLowerCase()}.png`;
    const simple = `https://cdn.simpleicons.org/${simpleIconSlugs[key] || key.toLowerCase()}/${brandColors[key] || 'A1A1AA'}`;
    return [imageUrl, cached, cryptoIcons, simple].filter(Boolean);
  }, [imageUrl, key]);

  const currentUrl = urls[stage];
  const color = brandColors[key] || 'A1A1AA';

  useEffect(() => { setStage(0); }, [key, imageUrl]);

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center overflow-hidden flex-shrink-0 border border-border/50 bg-secondary shadow-inner',
        dims.box,
        className
      )}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {currentUrl ? (
        <img
          src={currentUrl}
          alt={symbol}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onLoad={() => currentUrl && cacheTokenLogo(key, currentUrl)}
          onError={() => setStage((s) => s + 1)}
          className={cn('object-contain rounded-full', dims.img)}
        />
      ) : (
        <span className={cn('font-display font-bold tracking-normal', dims.text)} style={{ color: `#${color}` }}>
          {key.slice(0, 3)}
        </span>
      )}
    </div>
  );
}
