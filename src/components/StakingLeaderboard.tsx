import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Trophy, Medal, Crown, Star } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface LeaderEntry {
  wallet_id: string;
  display_name: string;
  total_staked: number;
  total_earned: number;
  rank: number;
}

const BADGES = [
  { min: 10000, label: 'Diamond', color: 'text-blue-400', bg: 'bg-blue-400/10' },
  { min: 5000, label: 'Gold', color: 'text-yellow-400', bg: 'bg-yellow-400/10' },
  { min: 1000, label: 'Silver', color: 'text-gray-400', bg: 'bg-gray-400/10' },
  { min: 0, label: 'Bronze', color: 'text-orange-400', bg: 'bg-orange-400/10' },
];

function getBadge(totalStaked: number) {
  return BADGES.find(b => totalStaked >= b.min) || BADGES[BADGES.length - 1];
}

export function StakingLeaderboard() {
  const [leaders, setLeaders] = useState<LeaderEntry[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    loadLeaderboard();
  }, []);

  const loadLeaderboard = async () => {
    try {
      // Get earn subscriptions with profiles
      const { data: subs } = await supabase
        .from('earn_subscriptions')
        .select('wallet_id, principal_qty, total_user_earned, token')
        .eq('status', 'active');

      if (!subs || subs.length === 0) {
        setIsLoading(false);
        return;
      }

      // Aggregate by wallet
      const walletMap: Record<string, { staked: number; earned: number }> = {};
      subs.forEach(s => {
        if (!walletMap[s.wallet_id]) walletMap[s.wallet_id] = { staked: 0, earned: 0 };
        walletMap[s.wallet_id].staked += s.principal_qty;
        walletMap[s.wallet_id].earned += s.total_user_earned;
      });

      // Get wallet owners
      const walletIds = Object.keys(walletMap);
      const { data: wallets } = await supabase
        .from('wallets')
        .select('id, user_id')
        .in('id', walletIds);

      if (!wallets) { setIsLoading(false); return; }

      const userIds = wallets.map(w => w.user_id);
      const { data: profiles } = await supabase
        .from('profiles')
        .select('user_id, display_name')
        .in('user_id', userIds);

      const entries: LeaderEntry[] = wallets.map((w, _i) => {
        const profile = profiles?.find(p => p.user_id === w.user_id);
        const data = walletMap[w.id];
        return {
          wallet_id: w.id,
          display_name: profile?.display_name || 'Anonymous',
          total_staked: data.staked,
          total_earned: data.earned,
          rank: 0,
        };
      });

      entries.sort((a, b) => b.total_staked - a.total_staked);
      entries.forEach((e, i) => { e.rank = i + 1; });

      setLeaders(entries.slice(0, 10));
    } catch (e) {
      console.error('Leaderboard error:', e);
    } finally {
      setIsLoading(false);
    }
  };

  const RankIcon = ({ rank }: { rank: number }) => {
    if (rank === 1) return <Crown className="w-5 h-5 text-yellow-400" />;
    if (rank === 2) return <Medal className="w-5 h-5 text-gray-400" />;
    if (rank === 3) return <Medal className="w-5 h-5 text-orange-400" />;
    return <span className="w-5 text-center text-sm font-bold text-muted-foreground">#{rank}</span>;
  };

  if (isLoading) {
    return (
      <div className="bg-card rounded-2xl p-5 border border-border/50">
        <h3 className="font-semibold mb-3 flex items-center gap-2">
          <Trophy className="w-4 h-4 text-accent" /> Staking Leaderboard
        </h3>
        <div className="space-y-3">
          {[1, 2, 3].map(i => <div key={i} className="h-12 shimmer rounded-xl" />)}
        </div>
      </div>
    );
  }

  if (leaders.length === 0) return null;

  return (
    <div className="bg-card rounded-2xl p-5 border border-border/50">
      <h3 className="font-semibold mb-4 flex items-center gap-2">
        <Trophy className="w-4 h-4 text-accent" />
        Staking Leaderboard
      </h3>

      <div className="space-y-2">
        {leaders.map((entry, i) => {
          const badge = getBadge(entry.total_staked);
          return (
            <motion.div
              key={entry.wallet_id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: i * 0.05 }}
              className={cn(
                "flex items-center gap-3 p-3 rounded-xl",
                entry.rank <= 3 ? "bg-accent/5 border border-accent/10" : "bg-secondary/30"
              )}
            >
              <RankIcon rank={entry.rank} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold text-sm truncate">
                    {entry.display_name.slice(0, 2)}***{entry.display_name.slice(-1)}
                  </p>
                  <span className={cn("text-[10px] px-1.5 py-0.5 rounded-full font-medium", badge.bg, badge.color)}>
                    {badge.label}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">Earned: {entry.total_earned.toFixed(4)}</p>
              </div>
              <div className="text-right">
                <p className="text-sm font-semibold tabular-nums">{entry.total_staked.toFixed(2)}</p>
                <p className="text-[10px] text-muted-foreground">staked</p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
