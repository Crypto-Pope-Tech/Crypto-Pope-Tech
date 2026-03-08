import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { DollarSign, TrendingUp, Gift, Users } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface PlatformStats {
  totalAUM: number;
  totalYieldDistributed: number;
  activeEarnSubs: number;
  platformRevenue: number;
}

export function PlatformAnalytics() {
  const [stats, setStats] = useState<PlatformStats>({
    totalAUM: 0,
    totalYieldDistributed: 0,
    activeEarnSubs: 0,
    platformRevenue: 0,
  });
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadStats();
  }, []);

  const loadStats = async () => {
    try {
      // Total AUM from balances
      const { data: balances } = await supabase
        .from('balances')
        .select('usd_value');
      const totalAUM = balances?.reduce((sum, b) => sum + (Number(b.usd_value) || 0), 0) || 0;

      // Active earn subscriptions
      const { data: earnSubs, count } = await supabase
        .from('earn_subscriptions')
        .select('total_user_earned, total_platform_earned', { count: 'exact' })
        .eq('status', 'active');

      const totalYieldDistributed = earnSubs?.reduce((sum, s) => sum + (Number(s.total_user_earned) || 0), 0) || 0;
      const platformRevenue = earnSubs?.reduce((sum, s) => sum + (Number(s.total_platform_earned) || 0), 0) || 0;

      setStats({
        totalAUM,
        totalYieldDistributed,
        activeEarnSubs: count || 0,
        platformRevenue,
      });
    } catch (error) {
      console.error('Failed to load platform analytics:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const cards = [
    {
      label: 'Total AUM',
      value: `$${stats.totalAUM.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      icon: DollarSign,
      color: 'text-accent',
      bg: 'bg-accent/10',
    },
    {
      label: 'Yield Distributed',
      value: `$${stats.totalYieldDistributed.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      icon: Gift,
      color: 'text-success',
      bg: 'bg-success/10',
    },
    {
      label: 'Active Earn Subs',
      value: stats.activeEarnSubs.toString(),
      icon: Users,
      color: 'text-primary',
      bg: 'bg-primary/10',
    },
    {
      label: 'Platform Revenue',
      value: `$${stats.platformRevenue.toLocaleString(undefined, { maximumFractionDigits: 2 })}`,
      icon: TrendingUp,
      color: 'text-warning',
      bg: 'bg-warning/10',
    },
  ];

  return (
    <div className="space-y-4">
      <h3 className="font-semibold text-lg flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-accent" />
        Platform Analytics
      </h3>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <motion.div
            key={card.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.1 }}
            className="bg-card rounded-2xl p-5 border border-border hover:border-accent/30 transition-all"
          >
            <div className="flex items-center justify-between mb-3">
              <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", card.bg)}>
                <card.icon className={cn("w-5 h-5", card.color)} />
              </div>
            </div>
            <p className="text-2xl font-bold">
              {isLoading ? <span className="shimmer inline-block w-20 h-6 rounded" /> : card.value}
            </p>
            <p className="text-sm text-muted-foreground">{card.label}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
