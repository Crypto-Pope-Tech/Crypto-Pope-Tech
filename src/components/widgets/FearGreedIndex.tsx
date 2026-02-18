import { motion } from 'framer-motion';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FearGreedIndexProps {
  className?: string;
}

export function FearGreedIndex({ className }: FearGreedIndexProps) {
  // Simulated Fear & Greed value (0-100)
  // In production, this would come from an API like alternative.me
  const value = 65; // Greed territory
  
  const getLabel = (v: number) => {
    if (v <= 25) return 'Extreme Fear';
    if (v <= 40) return 'Fear';
    if (v <= 60) return 'Neutral';
    if (v <= 75) return 'Greed';
    return 'Extreme Greed';
  };
  
  const getColor = (v: number) => {
    if (v <= 25) return 'hsl(0, 70%, 50%)';
    if (v <= 40) return 'hsl(30, 80%, 50%)';
    if (v <= 60) return 'hsl(45, 100%, 50%)';
    if (v <= 75) return 'hsl(120, 50%, 50%)';
    return 'hsl(142, 70%, 45%)';
  };
  
  const label = getLabel(value);
  const color = getColor(value);
  const rotation = (value / 100) * 180 - 90; // -90 to 90 degrees

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn("bg-card rounded-xl p-4 border border-border/50", className)}
    >
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-medium text-muted-foreground">Fear & Greed Index</h4>
        <span className="text-xs text-muted-foreground/70">Updated 1h ago</span>
      </div>
      
      {/* Gauge */}
      <div className="relative flex justify-center mb-3">
        <svg width="120" height="70" viewBox="0 0 120 70">
          {/* Background arc */}
          <path
            d="M 10 60 A 50 50 0 0 1 110 60"
            fill="none"
            stroke="hsl(var(--muted))"
            strokeWidth="8"
            strokeLinecap="round"
          />
          {/* Gradient arc */}
          <defs>
            <linearGradient id="gaugeGradient" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="hsl(0, 70%, 50%)" />
              <stop offset="25%" stopColor="hsl(30, 80%, 50%)" />
              <stop offset="50%" stopColor="hsl(45, 100%, 50%)" />
              <stop offset="75%" stopColor="hsl(120, 50%, 50%)" />
              <stop offset="100%" stopColor="hsl(142, 70%, 45%)" />
            </linearGradient>
          </defs>
          <path
            d="M 10 60 A 50 50 0 0 1 110 60"
            fill="none"
            stroke="url(#gaugeGradient)"
            strokeWidth="8"
            strokeLinecap="round"
            strokeDasharray={`${(value / 100) * 157} 157`}
          />
          {/* Needle */}
          <motion.g
            initial={{ rotate: -90 }}
            animate={{ rotate: rotation }}
            transition={{ type: 'spring', stiffness: 100, damping: 15 }}
            style={{ transformOrigin: '60px 60px' }}
          >
            <line
              x1="60"
              y1="60"
              x2="60"
              y2="20"
              stroke="hsl(var(--foreground))"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <circle cx="60" cy="60" r="4" fill="hsl(var(--foreground))" />
          </motion.g>
        </svg>
      </div>
      
      <div className="text-center">
        <p className="text-2xl font-bold tabular-nums" style={{ color }}>{value}</p>
        <p className="text-sm font-medium" style={{ color }}>{label}</p>
      </div>
    </motion.div>
  );
}
