import { motion } from 'framer-motion';
import { Globe, DollarSign, BarChart3, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { fetchMarketAssets, type MarketAsset } from '@/lib/marketData';

interface MarketOverviewProps {
  className?: string;
}

export function MarketOverview({ className }: MarketOverviewProps) {
  const [assets, setAssets] = useState<MarketAsset[]>([]);

  useEffect(() => {
    fetchMarketAssets(['BTC', 'ETH', 'USDT']).then(setAssets).catch(() => setAssets([]));
  }, []);

  const marketCap = assets.reduce((sum, asset) => sum + (asset.marketCap || 0), 0);
  const volume = assets.reduce((sum, asset) => sum + (asset.volume24h || 0), 0);
  const btc = assets.find((asset) => asset.symbol === 'BTC');
  const stats = [
    { label: 'Tracked market cap', value: marketCap ? `$${(marketCap / 1e9).toFixed(2)}B` : 'Unavailable', change: btc ? `${btc.change24h >= 0 ? '+' : ''}${btc.change24h.toFixed(2)}%` : '—', isPositive: (btc?.change24h || 0) >= 0, icon: Globe },
    { label: '24h volume', value: volume ? `$${(volume / 1e9).toFixed(2)}B` : 'Unavailable', change: 'Live', isPositive: true, icon: BarChart3 },
    { label: 'BTC price', value: btc ? `$${btc.price.toLocaleString()}` : 'Unavailable', change: btc ? `${btc.change24h >= 0 ? '+' : ''}${btc.change24h.toFixed(2)}%` : '—', isPositive: (btc?.change24h || 0) >= 0, icon: DollarSign },
    { label: 'Tracked assets', value: assets.length ? assets.length.toString() : 'Unavailable', change: 'Live', isPositive: true, icon: Activity },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn("bg-card rounded-xl p-4 border border-border/50", className)}
    >
      <h4 className="text-sm font-medium text-muted-foreground mb-3">Market Overview</h4>
      
      <div className="grid grid-cols-2 gap-3">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          
          return (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.05 }}
              className="bg-secondary/50 rounded-lg p-3"
            >
              <div className="flex items-center gap-2 mb-1.5">
                <Icon className="w-3.5 h-3.5 text-muted-foreground" />
                <span className="text-xs text-muted-foreground">{stat.label}</span>
              </div>
              <p className="font-semibold text-sm">{stat.value}</p>
              <p className={cn(
                "text-xs font-medium",
                stat.isPositive ? "text-success" : "text-destructive"
              )}>
                {stat.change}
              </p>
            </motion.div>
          );
        })}
      </div>
    </motion.div>
  );
}
