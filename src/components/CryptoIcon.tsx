import { useState } from 'react';
import { cn } from '@/lib/utils';

interface CryptoIconProps {
  symbol: string;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}

/**
 * Token icon resolver — fetches real brand logos from the web.
 * Primary source: CoinGecko CDN (high-resolution, official artwork).
 * Fallback 1: Simple Icons CDN (vector, brand-correct color).
 * Fallback 2: Monogram.
 */

// CoinGecko coin IDs → official high-res logo
const coingeckoIds: Record<string, string> = {
  btc: 'bitcoin/images/1', eth: 'ethereum/images/279', usdt: 'tether/images/325',
  usdc: 'usd-coin/images/6319', bnb: 'binance-coin/images/825', sol: 'solana/images/4128',
  xrp: 'xrp/images/44', ada: 'cardano/images/975', doge: 'dogecoin/images/5',
  dot: 'polkadot-new/images/12171', avax: 'avalanche-2/images/12559',
  matic: 'matic-network/images/4713', link: 'chainlink/images/877',
  uni: 'uniswap/images/12504', ltc: 'litecoin/images/2', atom: 'cosmos/images/1481',
  near: 'near/images/10365', apt: 'aptos/images/26455', arb: 'arbitrum/images/16547',
  op: 'optimism-ethereum/images/25244', shib: 'shiba-inu/images/11939',
  trx: 'tron/images/1094', etc: 'ethereum-classic/images/453',
  xlm: 'stellar/images/100', fil: 'filecoin/images/12817', algo: 'algorand/images/4380',
  xtz: 'tezos/images/976', vet: 'vechain/images/1167', icp: 'internet-computer/images/14495',
  hbar: 'hedera-hashgraph/images/3688', sand: 'the-sandbox/images/12129',
  mana: 'decentraland/images/878', axs: 'axie-infinity/images/13029',
  pepe: 'pepe/images/29850', wbtc: 'wrapped-bitcoin/images/7598',
  dai: 'dai/images/9956', cake: 'pancakeswap-token/images/12632',
  ftm: 'fantom/images/4001', aave: 'aave/images/12645', mkr: 'maker/images/1364',
  grt: 'the-graph/images/13397', sushi: 'sushi/images/12271',
};

// Simple Icons slug fallbacks
const slugOverrides: Record<string, string> = {
  btc: 'bitcoin', eth: 'ethereum', usdt: 'tether', usdc: 'usdc',
  bnb: 'binance', sol: 'solana', xrp: 'xrp', ada: 'cardano',
  doge: 'dogecoin', dot: 'polkadot', avax: 'avalanche',
  matic: 'polygon', link: 'chainlink', uni: 'uniswap', ltc: 'litecoin',
  atom: 'cosmos', near: 'near', shib: 'shibainu', trx: 'tron',
  xlm: 'stellar', fil: 'filecoin', algo: 'algorand',
};

const brandColors: Record<string, string> = {
  btc: 'F7931A', eth: '627EEA', usdt: '26A17B', usdc: '2775CA',
  bnb: 'F0B90B', sol: '9945FF', xrp: '23292F', ada: '0033AD',
  doge: 'C2A633', dot: 'E6007A', avax: 'E84142', matic: '8247E5',
  link: '2A5ADA', uni: 'FF007A', ltc: '345D9D', atom: '2E3148',
  near: '00C08B', apt: '000000', arb: '28A0F0', op: 'FF0420',
  shib: 'FFA409', trx: 'EF0027', etc: '328332', xlm: '7D00FF',
  fil: '0090FF', algo: '000000', xtz: 'A6E000', vet: '15BDFF',
};

const sizeMap = {
  xs: { box: 'w-6 h-6', img: 'w-5 h-5' },
  sm: { box: 'w-8 h-8', img: 'w-7 h-7' },
  md: { box: 'w-10 h-10', img: 'w-9 h-9' },
  lg: { box: 'w-14 h-14', img: 'w-12 h-12' },
  xl: { box: 'w-20 h-20', img: 'w-[72px] h-[72px]' },
};

export function CryptoIcon({ symbol, size = 'md', className }: CryptoIconProps) {
  const key = symbol.toLowerCase();
  const dims = sizeMap[size];
  const [stage, setStage] = useState<0 | 1 | 2>(0); // 0=coingecko, 1=simpleicons, 2=monogram

  const cgId = coingeckoIds[key];
  const slug = slugOverrides[key] || key;
  const color = brandColors[key] || 'A1A1AA';

  // CoinGecko coin image (high-res official artwork)
  const cgUrl = cgId ? `https://assets.coingecko.com/coins/images/${cgId.split('/images/')[1]}/large/${cgId.split('/')[0]}.png` : '';
  const siUrl = `https://cdn.simpleicons.org/${slug}/${color}`;

  const showImage = (stage === 0 && cgUrl) || stage === 1;
  const url = stage === 0 ? cgUrl : siUrl;

  return (
    <div
      className={cn(
        'rounded-full flex items-center justify-center bg-white/[0.04] border-hairline overflow-hidden flex-shrink-0',
        dims.box,
        className
      )}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {showImage ? (
        <img
          src={url}
          alt={symbol}
          loading="lazy"
          onError={() => setStage((s) => (s === 0 ? 1 : 2))}
          className={cn('object-contain', dims.img)}
        />
      ) : (
        <span
          className="font-display font-bold text-foreground text-[10px] tracking-wide"
          style={{ color: `#${color}` }}
        >
          {symbol.slice(0, 3).toUpperCase()}
        </span>
      )}
    </div>
  );
}
