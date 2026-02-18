import { useState } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { TrendingUp, TrendingDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface PortfolioPerformanceProps {
  sparklineData: number[];
  totalValue: number;
  changePercent: number;
  className?: string;
}

const timeframes = ['24H', '7D', '30D', '90D'] as const;

export function PortfolioPerformance({ 
  sparklineData, 
  totalValue, 
  changePercent,
  className 
}: PortfolioPerformanceProps) {
  const [activeTimeframe, setActiveTimeframe] = useState<typeof timeframes[number]>('24H');
  
  const isPositive = changePercent >= 0;
  const chartColor = isPositive ? 'hsl(142, 70%, 45%)' : 'hsl(0, 70%, 50%)';
  
  // Convert sparkline data to chart format
  const chartData = sparklineData.map((value, index) => ({
    time: index,
    value: value || totalValue,
  }));

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn("bg-card rounded-xl p-4 border border-border/50", className)}
    >
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-medium text-muted-foreground">Portfolio Performance</h4>
        <div className={cn(
          "flex items-center gap-1 text-sm font-medium",
          isPositive ? "text-success" : "text-destructive"
        )}>
          {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
          {isPositive ? '+' : ''}{changePercent.toFixed(2)}%
        </div>
      </div>
      
      {/* Timeframe selector */}
      <div className="flex gap-1 mb-3">
        {timeframes.map((tf) => (
          <button
            key={tf}
            onClick={() => setActiveTimeframe(tf)}
            className={cn(
              "px-2.5 py-1 rounded-md text-xs font-medium transition-colors",
              activeTimeframe === tf
                ? "bg-accent text-accent-foreground"
                : "bg-secondary text-muted-foreground hover:text-foreground"
            )}
          >
            {tf}
          </button>
        ))}
      </div>
      
      {/* Chart */}
      <div className="h-32 -mx-2">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={chartData}>
            <defs>
              <linearGradient id="portfolioGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={chartColor} stopOpacity={0.3} />
                <stop offset="100%" stopColor={chartColor} stopOpacity={0} />
              </linearGradient>
            </defs>
            <XAxis dataKey="time" hide />
            <YAxis domain={['dataMin', 'dataMax']} hide />
            <Tooltip
              content={({ active, payload }) => {
                if (active && payload?.[0]) {
                  return (
                    <div className="bg-popover text-popover-foreground px-2 py-1 rounded-lg text-xs shadow-lg border border-border">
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
              stroke={chartColor}
              strokeWidth={2}
              fill="url(#portfolioGradient)"
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      
      <div className="flex justify-between text-xs text-muted-foreground mt-2">
        <span>Start of period</span>
        <span>Now</span>
      </div>
    </motion.div>
  );
}
