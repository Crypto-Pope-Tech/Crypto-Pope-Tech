import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Gift, Copy, Users, Check, Share2, TrendingUp } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface Referral {
  id: string;
  referral_code: string;
  status: string;
  bonus_earned: number;
  created_at: string;
  completed_at: string | null;
}

export function ReferralPage() {
  const { user } = useAuth();
  const [referralCode, setReferralCode] = useState('');
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (user) loadReferralData();
  }, [user]);

  const loadReferralData = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('referral_code')
        .eq('user_id', user!.id)
        .single();

      if (profile?.referral_code) {
        setReferralCode(profile.referral_code);
      }

      const { data: refs } = await supabase
        .from('referrals' as any)
        .select('*')
        .eq('referrer_id', user!.id)
        .order('created_at', { ascending: false }) as any;

      if (refs) setReferrals(refs);
    } catch (error) {
      console.error('Failed to load referral data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = async () => {
    const link = `${window.location.origin}/auth/signup?ref=${referralCode}`;
    await navigator.clipboard.writeText(link);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleShare = async () => {
    const link = `${window.location.origin}/auth/signup?ref=${referralCode}`;
    if (navigator.share) {
      await navigator.share({
        title: 'Join Crypto Pope',
        text: 'Join Crypto Pope and start earning 25% daily yield on your crypto!',
        url: link,
      });
    } else {
      handleCopy();
    }
  };

  const totalEarned = referrals.reduce((sum, r) => sum + r.bonus_earned, 0);
  const completedCount = referrals.filter(r => r.status === 'completed').length;

  return (
    <div className="min-h-screen bg-background pb-24">
      <TopBar title="Refer & Earn" showBack />

      <div className="px-4 py-4 space-y-6 max-w-lg mx-auto">
        {/* Hero */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent/20 via-accent/10 to-background border border-accent/20 p-6"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Gift className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium text-accent">Referral Program</span>
            </div>
            <h2 className="text-2xl font-bold mb-1">Invite & Earn Bonus</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Share your referral link. When your friend deposits, you both earn a 5% bonus yield!
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">Friends Referred</p>
                <p className="text-lg font-bold">{completedCount}</p>
              </div>
              <div className="bg-card/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">Bonus Earned</p>
                <p className="text-lg font-bold text-success">${totalEarned.toFixed(2)}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Referral Code */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-card rounded-2xl p-5 border border-border/50"
        >
          <h3 className="font-semibold mb-3">Your Referral Code</h3>
          <div className="flex items-center gap-3 mb-4">
            <div className="flex-1 bg-secondary rounded-xl px-4 py-3 font-mono text-lg font-bold tracking-widest text-center">
              {referralCode || '--------'}
            </div>
            <Button
              variant="outline"
              size="icon"
              className="h-12 w-12 rounded-xl"
              onClick={handleCopy}
            >
              {copied ? <Check className="w-5 h-5 text-success" /> : <Copy className="w-5 h-5" />}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <Button onClick={handleCopy} variant="outline" className="rounded-xl h-12">
              <Copy className="w-4 h-4 mr-2" />
              Copy Link
            </Button>
            <Button onClick={handleShare} className="rounded-xl h-12 btn-accent">
              <Share2 className="w-4 h-4 mr-2" />
              Share
            </Button>
          </div>
        </motion.div>

        {/* How It Works */}
        <div className="bg-card rounded-2xl p-5 border border-border/50">
          <h3 className="font-semibold mb-3">How It Works</h3>
          <div className="space-y-3">
            {[
              { step: '1', title: 'Share Your Link', desc: 'Send your unique referral link to friends' },
              { step: '2', title: 'Friend Signs Up', desc: 'They create an account using your link' },
              { step: '3', title: 'Friend Deposits', desc: 'When they make their first deposit' },
              { step: '4', title: 'You Both Earn', desc: '5% bonus yield for both of you!' },
            ].map((item) => (
              <div key={item.step} className="flex items-start gap-3">
                <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                  <span className="text-sm font-bold text-accent">{item.step}</span>
                </div>
                <div>
                  <p className="font-medium text-sm">{item.title}</p>
                  <p className="text-xs text-muted-foreground">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Referral History */}
        {referrals.length > 0 && (
          <div className="bg-card rounded-2xl p-5 border border-border/50">
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Users className="w-4 h-4 text-accent" />
              Referral History
            </h3>
            <div className="space-y-3">
              {referrals.map((ref) => (
                <div key={ref.id} className="flex items-center justify-between py-2 border-b last:border-0 border-border/50">
                  <div>
                    <p className="text-sm font-medium">Referral #{ref.referral_code.slice(0, 6)}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(ref.created_at).toLocaleDateString()}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={cn(
                      "text-xs font-medium px-2 py-1 rounded-full",
                      ref.status === 'completed' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                    )}>
                      {ref.status}
                    </span>
                    {ref.bonus_earned > 0 && (
                      <p className="text-xs text-success mt-1">+${ref.bonus_earned.toFixed(2)}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <SecondaryNav />
    </div>
  );
}
