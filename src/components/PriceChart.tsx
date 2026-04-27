import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip, ReferenceLine } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { CryptoIcon } from '@/components/CryptoIcon';
import { fetchTokenHistory } from '@/lib/marketData';
import { cn } from '@/lib/utils';

interface PriceChartProps {
  symbol: string;
  name: string;
  price: number;
  change24h: number;
  data: number[];
  imageUrl?: string;
  className?: string;
}

const timeframes = [
  { label: '24H', days: 1 },
  { label: '7D', days: 7 },
  { label: '30D', days: 30 },
  { label: '1Y', days: 365 },
] as const;
type Timeframe = typeof timeframes[number]['label'];

export function PriceChart({ symbol, name, price, change24h, data, imageUrl, className }: PriceChartProps) {
  const [tf, setTf] = useState<Timeframe>('7D');
  const [history, setHistory] = useState<number[]>(data || []);

  useEffect(() => { setHistory(data || []); }, [data, symbol]);
  useEffect(() => {
    const cfg = timeframes.find((t) => t.label === tf);
    if (!cfg) return;
    fetchTokenHistory(symbol, cfg.days).then((series) => { if (series.length) setHistory(series); });
  }, [symbol, tf]);

  const chartData = useMemo(() => (history.length ? history : data || []).map((value, i) => ({ i, value })), [history, data]);
  const isPositive = change24h >= 0;
  const stroke = isPositive ? 'hsl(var(--success))' : 'hsl(var(--destructive))';
  const min = chartData.length ? Math.min(...chartData.map(d => d.value)) : price;
  const max = chartData.length ? Math.max(...chartData.map(d => d.value)) : price;
  const avg = chartData.length ? (min + max) / 2 : price;

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn('premium-panel relative overflow-hidden rounded-[24px] p-4', className)}
    >
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_0%,hsl(var(--foreground)/0.11),transparent_36%),linear-gradient(135deg,hsl(var(--card)),hsl(var(--secondary)/0.58))]" />
      <div className="relative mb-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CryptoIcon symbol={symbol} imageUrl={imageUrl} size="md" />
          <div>
            <p className="font-display text-sm font-semibold leading-tight text-foreground">{name}</p>
            <p className="font-mono text-[11px] uppercase tracking-normal text-muted-foreground">{symbol}/USD</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-display text-base font-semibold tabular-nums text-foreground">${price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: price < 1 ? 6 : 2 })}</p>
          <span className={cn('chip mt-1', isPositive ? 'chip-success' : 'chip-loss')}>
            {isPositive ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}{isPositive ? '+' : ''}{change24h.toFixed(2)}%
          </span>
        </div>
      </div>

      <div className="relative -mx-2 h-40">
        {chartData.length ? (
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 8, right: 8, left: 8, bottom: 0 }}>
              <defs><linearGradient id={`grad-${symbol}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={stroke} stopOpacity={0.34} /><stop offset="100%" stopColor={stroke} stopOpacity={0} /></linearGradient></defs>
              <XAxis dataKey="i" hide /><YAxis domain={['dataMin', 'dataMax']} hide />
              <ReferenceLine y={avg} stroke="hsl(var(--border) / 0.55)" strokeDasharray="3 5" />
              <Tooltip cursor={{ stroke: 'hsl(var(--foreground) / 0.18)', strokeWidth: 1 }} content={({ active, payload }) => active && payload?.[0] ? <div className="rounded-lg border border-border/60 bg-popover px-2.5 py-1.5 font-mono text-xs shadow-lg">${(payload[0].value as number).toLocaleString(undefined, { maximumFractionDigits: 4 })}</div> : null} />
              <Area type="monotone" dataKey="value" stroke={stroke} strokeWidth={2.5} fill={`url(#grad-${symbol})`} animationDuration={450} />
            </AreaChart>
          </ResponsiveContainer>
        ) : <div className="flex h-full items-center justify-center text-sm text-muted-foreground">Loading market history…</div>}
      </div>

      <div className="relative mt-2 flex justify-between px-1 font-mono text-[10px] text-muted-foreground"><span>L: ${min.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span><span>H: ${max.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span></div>
      <div className="relative mt-3 flex gap-1 rounded-2xl border border-border/50 bg-background/35 p-1">
        {timeframes.map((t) => <button key={t.label} onClick={() => setTf(t.label)} className={cn('h-8 flex-1 rounded-xl text-[11px] font-semibold transition-all', tf === t.label ? 'bg-foreground text-background shadow-button' : 'text-muted-foreground hover:text-foreground')}>{t.label}</button>)}
      </div>
    </motion.div>
  );
}
