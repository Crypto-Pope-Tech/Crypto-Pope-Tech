import { motion } from 'framer-motion';
import { Globe, DollarSign, BarChart3, Activity } from 'lucide-react';
import { cn } from '@/lib/utils';

interface MarketOverviewProps {
  className?: string;
}

export function MarketOverview({ className }: MarketOverviewProps) {
  // Simulated market data - in production this would come from an API
  const stats = [
    {
      label: 'Total Market Cap',
      value: '$2.45T',
      change: '+2.34%',
      isPositive: true,
      icon: Globe,
    },
    {
      label: '24h Volume',
      value: '$98.7B',
      change: '+5.67%',
      isPositive: true,
      icon: BarChart3,
    },
    {
      label: 'BTC Dominance',
      value: '52.3%',
      change: '-0.42%',
      isPositive: false,
      icon: DollarSign,
    },
    {
      label: 'Active Coins',
      value: '12,847',
      change: '+24',
      isPositive: true,
      icon: Activity,
    },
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
