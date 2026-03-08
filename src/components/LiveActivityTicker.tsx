import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpFromLine, ArrowDownToLine, RefreshCw, TrendingUp } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface ActivityItem {
  id: string;
  type: string;
  amount: number;
  token: string;
  created_at: string;
}

const TYPE_CONFIG: Record<string, { icon: typeof ArrowUpFromLine; label: string; color: string }> = {
  deposit: { icon: ArrowUpFromLine, label: 'Deposit', color: 'text-success' },
  withdrawal: { icon: ArrowDownToLine, label: 'Withdrawal', color: 'text-warning' },
  trade: { icon: TrendingUp, label: 'Trade', color: 'text-accent' },
  transfer: { icon: RefreshCw, label: 'Transfer', color: 'text-primary' },
};

export function LiveActivityTicker() {
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    // Fetch recent completed transactions
    const load = async () => {
      const { data } = await supabase
        .from('transactions')
        .select('id, type, amount, token, created_at')
        .eq('status', 'completed')
        .order('created_at', { ascending: false })
        .limit(20);
      if (data) setActivities(data);
    };
    load();

    // Subscribe to new transactions
    const channel = supabase
      .channel('live-activity')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'transactions',
      }, (payload) => {
        const tx = payload.new as ActivityItem;
        setActivities(prev => [tx, ...prev].slice(0, 20));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  // Rotate through activities
  useEffect(() => {
    if (activities.length === 0) return;
    const interval = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % activities.length);
    }, 3000);
    return () => clearInterval(interval);
  }, [activities.length]);

  if (activities.length === 0) return null;

  const current = activities[currentIndex];
  const config = TYPE_CONFIG[current.type] || TYPE_CONFIG.trade;
  const Icon = config.icon;
  const timeAgo = getTimeAgo(current.created_at);

  return (
    <div className="bg-card/50 border border-border/30 rounded-xl px-4 py-2.5 overflow-hidden">
      <div className="flex items-center gap-2 text-xs text-muted-foreground mb-1">
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-success opacity-75"></span>
          <span className="relative inline-flex rounded-full h-2 w-2 bg-success"></span>
        </span>
        Live Activity
      </div>
      <AnimatePresence mode="wait">
        <motion.div
          key={current.id + currentIndex}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3 }}
          className="flex items-center gap-2"
        >
          <Icon className={cn("w-4 h-4", config.color)} />
          <span className="font-medium text-sm">
            {config.label}: {current.amount.toFixed(4)} {current.token}
          </span>
          <span className="text-xs text-muted-foreground ml-auto">{timeAgo}</span>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function getTimeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}
