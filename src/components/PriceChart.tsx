import { useState, useMemo } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { CryptoIcon } from '@/components/CryptoIcon';
import { cn } from '@/lib/utils';

interface PriceChartProps {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  data: number[];
  className?: string;
}

const timeframes = ['1H', '24H', '7D', '30D', '1Y'] as const;
type Timeframe = typeof timeframes[number];

/** Generate synthetic data for a timeframe based on a base sparkline. */
function expandSeries(base: number[], tf: Timeframe): number[] {
  if (!base?.length) return [];
  const target = { '1H': 24, '24H': 48, '7D': 84, '30D': 60, '1Y': 52 }[tf];
  const out: number[] = [];
  for (let i = 0; i < target; i++) {
    const t = (i / (target - 1)) * (base.length - 1);
    const lo = Math.floor(t);
    const hi = Math.min(lo + 1, base.length - 1);
    const frac = t - lo;
    const v = base[lo] * (1 - frac) + base[hi] * frac;
    // small deterministic jitter for visual texture
    const jitter = (Math.sin(i * 1.7 + base.length) * 0.003) * v;
    out.push(v + jitter);
  }
  return out;
}

export function PriceChart({ symbol, name, price, change24h, data, className }: PriceChartProps) {
  const [tf, setTf] = useState<Timeframe>('24H');

  const chartData = useMemo(() => {
    const series = expandSeries(data, tf);
    return series.map((value, i) => ({ i, value }));
  }, [data, tf]);

  const isPositive = change24h >= 0;
  const stroke = isPositive ? 'hsl(152, 72%, 48%)' : 'hsl(0, 85%, 60%)';
  const min = chartData.length ? Math.min(...chartData.map(d => d.value)) : 0;
  const max = chartData.length ? Math.max(...chartData.map(d => d.value)) : 0;
  const avg = chartData.length ? (min + max) / 2 : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn(
        'relative overflow-hidden rounded-2xl border-hairline bg-surface-token p-4',
        className
      )}
    >
      <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-white/[0.03] blur-3xl pointer-events-none" />

      {/* Header */}
      <div className="flex items-center justify-between mb-3 relative">
        <div className="flex items-center gap-3">
          <CryptoIcon symbol={symbol} size="md" />
          <div>
            <p className="font-display font-semibold text-foreground text-sm leading-tight">{name}</p>
            <p className="text-[11px] text-muted-foreground font-mono uppercase tracking-wide">{symbol}/USD</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display font-semibold tabular-nums text-foreground text-base">
            ${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: price < 1 ? 4 : 2 })}
          </p>
          <span
            className={cn(
              'chip mt-1',
              isPositive ? 'chip-success' : 'chip-loss'
            )}
          >
            {isPositive ? <TrendingUp className="w-3 h-3" strokeWidth={2} /> : <TrendingDown className="w-3 h-3" strokeWidth={2} />}
            {isPositive ? '+' : ''}{change24h.toFixed(2)}%
          </span>
        </div>
      </div>

      {/* Chart */}
      <div className="h-36 -mx-2 relative">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
            <defs>
              <linearGradient id={`grad-${symbol}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={stroke} stopOpacity={0.35} />
                <stop offset="100%" stopColor={stroke} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="i" hide />
            <YAxis domain={['dataMin - 0.5', 'dataMax + 0.5']} hide />
            <ReferenceLine
              y={avg}
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray="3 4"
            />
            <Tooltip
              cursor={{ stroke: 'rgba(255,255,255,0.15)', strokeWidth: 1 }}
              content={({ active, payload }) => {
                if (active && payload?.[0]) {
                  return (
                    <div className="rounded-lg border-hairline bg-popover backdrop-blur-md px-2.5 py-1.5 text-xs font-mono shadow-lg">
                      ${(payload[0].value as number).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </div>
                  );
                }
                return null;
              }}
            />
            <Area
              type="monotone"
              dataKey="value"
              stroke={stroke}
              strokeWidth={2}
              fill={`url(#grad-${symbol})`}
              animationDuration={600}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Range markers */}
      <div className="flex justify-between text-[10px] font-mono text-muted-foreground mt-1 px-1">
        <span>L: ${min.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
        <span>H: ${max.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
      </div>

      {/* Timeframe selector */}
      <div className="flex gap-1 mt-3 p-1 rounded-xl bg-elevated-token border-hairline">
        {timeframes.map((t) => (
          <button
            key={t}
            onClick={() => setTf(t)}
            className={cn(
              'flex-1 py-1.5 rounded-lg text-[11px] font-semibold tracking-wide transition-all',
              tf === t
                ? 'bg-foreground text-background shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
            )}
          >
            {t}
          </button>
        ))}
      </div>
    </motion.div>
  );
}
