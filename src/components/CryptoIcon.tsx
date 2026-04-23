import { useState } from 'react';
import { cn } from '@/lib/utils';

interface CryptoIconProps {
  symbol: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// Brand-correct hex colors per Simple Icons brand guidelines
const brandColors: Record<string, string> = {
  btc: 'F7931A', eth: '627EEA', usdt: '26A17B', usdc: '2775CA',
  bnb: 'F0B90B', sol: '9945FF', xrp: '23292F', ada: '0033AD',
  doge: 'C2A633', dot: 'E6007A', avax: 'E84142', matic: '8247E5',
  link: '2A5ADA', uni: 'FF007A', ltc: '345D9D', atom: '2E3148',
  near: '00C08B', apt: '000000', arb: '28A0F0', op: 'FF0420',
  shib: 'FFA409', trx: 'EF0027', etc: '328332', xlm: '7D00FF',
  fil: '0090FF', algo: '000000', xtz: 'A6E000', vet: '15BDFF',
};

// Simple Icons slug overrides where the symbol differs from the slug
const slugOverrides: Record<string, string> = {
  btc: 'bitcoin', eth: 'ethereum', usdt: 'tether', usdc: 'usdc',
  bnb: 'binance', sol: 'solana', xrp: 'xrp', ada: 'cardano',
  doge: 'dogecoin', dot: 'polkadot', avax: 'avalanche',
  matic: 'polygon', link: 'chainlink', uni: 'uniswap', ltc: 'litecoin',
  atom: 'cosmos', near: 'near', shib: 'shibainu', trx: 'tron',
  xlm: 'stellar', fil: 'filecoin', algo: 'algorand',
};

const sizeMap = {
  sm: { box: 'w-8 h-8', img: 18 },
  md: { box: 'w-10 h-10', img: 22 },
  lg: { box: 'w-14 h-14', img: 30 },
};

export function CryptoIcon({ symbol, size = 'md', className }: CryptoIconProps) {
  const key = symbol.toLowerCase();
  const slug = slugOverrides[key] || key;
  const color = brandColors[key] || 'FFFFFF';
  const dims = sizeMap[size];
  const [errored, setErrored] = useState(false);

  const url = `https://cdn.simpleicons.org/${slug}/${color}`;

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center bg-elevated-token border-hairline flex-shrink-0',
        dims.box,
        className
      )}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {!errored ? (
        <img
          src={url}
          alt={symbol}
          width={dims.img}
          height={dims.img}
          loading="lazy"
          onError={() => setErrored(true)}
          className="object-contain"
        />
      ) : (
        <span
          className="font-display font-bold text-white text-[10px] tracking-wide"
          style={{ color: `#${color}` }}
        >
          {symbol.slice(0, 3).toUpperCase()}
        </span>
      )}
    </div>
  );
}
