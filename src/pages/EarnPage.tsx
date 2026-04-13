import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  TrendingUp, 
  Percent, 
  Coins, 
  ArrowRight, 
  Check, 
  Loader2, 
  ChevronRight,
  X,
  Gift,
  Clock,
  Wallet
} from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { Button } from '@/components/ui/button';
import { PullToRefresh } from '@/components/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  fetchTokens, 
  fetchWalletHoldings, 
  fetchUserWallet,
  type Token,
  type WalletHolding,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { StakingLeaderboard } from '@/components/StakingLeaderboard';

interface EarnSubscription {
  id: string;
  wallet_id: string;
  token: string;
  principal_qty: number;
  user_yield_rate: number;
  platform_yield_rate: number;
  total_user_earned: number;
  total_platform_earned: number;
  status: string;
  created_at: string;
  last_yield_at: string;
}

interface EarnPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function EarnPage({ onToast }: EarnPageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [subscriptions, setSubscriptions] = useState<EarnSubscription[]>([]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      const wallet = await fetchUserWallet(user.id);
      if (!wallet) return;

      const [tokensData, holdingsData, subsData] = await Promise.all([
        fetchTokens(),
        fetchWalletHoldings(wallet.id),
        supabase
          .from('earn_subscriptions')
          .select('*')
          .eq('wallet_id', wallet.id)
          .eq('status', 'active'),
      ]);

      setTokens(tokensData);
      setHoldings(holdingsData);
      setSubscriptions(subsData.data || []);
    } catch (error) {
      console.error('Failed to load earn data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = async () => {
    await loadData();
    onToast('Earn data refreshed!', 'success');
  };

  const handleSubscribe = async (token: Token) => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('subscribe-earn', {
        body: {
          token: token.symbol,
          action: 'subscribe',
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      onToast(`Successfully subscribed ${token.symbol} to Earn!`, 'success');
      setShowModal(false);
      loadData();
    } catch (error: any) {
      onToast(error.message || 'Failed to subscribe', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnsubscribe = async (token: string) => {
    if (!user) return;

    setIsSubmitting(true);
    try {
      const { data, error } = await supabase.functions.invoke('subscribe-earn', {
        body: {
          token,
          action: 'unsubscribe',
        },
      });

      if (error) throw error;
      if (data?.error) throw new Error(data.error);

      onToast(`Unsubscribed from ${token} Earn`, 'success');
      loadData();
    } catch (error: any) {
      onToast(error.message || 'Failed to unsubscribe', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getSubscription = (tokenSymbol: string) => {
    return subscriptions.find(s => s.token.toUpperCase() === tokenSymbol.toUpperCase());
  };

  const getHolding = (tokenSymbol: string) => {
    return holdings.find(h => h.token.toUpperCase() === tokenSymbol.toUpperCase());
  };

  const totalEarned = subscriptions.reduce((acc, sub) => {
    const token = tokens.find(t => t.symbol.toUpperCase() === sub.token.toUpperCase());
    return acc + (sub.total_user_earned * (token?.price || 0));
  }, 0);

  const totalStaked = subscriptions.reduce((acc, sub) => {
    const token = tokens.find(t => t.symbol.toUpperCase() === sub.token.toUpperCase());
    return acc + (sub.principal_qty * (token?.price || 0));
  }, 0);

  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background relative">
      <div className="bg-atmosphere" />
      <TopBar title="Earn" showBack />
      
      <div className="px-5 py-4 space-y-6 max-w-lg mx-auto pb-28 relative z-10">
        {/* Hero Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-accent/20 via-accent/10 to-background border border-accent/20 p-6"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-accent/10 rounded-full blur-3xl" />
          
          <div className="relative z-10">
            <div className="flex items-center gap-2 mb-2">
              <Gift className="w-5 h-5 text-accent" />
              <span className="text-sm font-medium text-accent">Spot Earn</span>
            </div>
            
            <h2 className="text-2xl font-bold mb-1">Earn 25% Daily</h2>
            <p className="text-sm text-muted-foreground mb-4">
              Hold your crypto and earn 25% of your holdings daily. 50% total yield split between you and the platform.
            </p>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-card/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">Total Staked</p>
                <p className="text-lg font-bold">${totalStaked.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
              <div className="bg-card/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground">Total Earned</p>
                <p className="text-lg font-bold text-success">${totalEarned.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</p>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Active Subscriptions */}
        {subscriptions.length > 0 && (
          <section>
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <TrendingUp className="w-4 h-4 text-accent" />
              Active Earn Positions
            </h3>
            <div className="space-y-3">
              {subscriptions.map((sub) => {
                const token = tokens.find(t => t.symbol.toUpperCase() === sub.token.toUpperCase());
                if (!token) return null;
                
                const dailyYield = sub.principal_qty * sub.user_yield_rate;
                const earnedValue = sub.total_user_earned * token.price;
                
                return (
                  <motion.div
                    key={sub.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="bg-card rounded-2xl p-4 shadow-card"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                        <div>
                          <p className="font-semibold">{token.name}</p>
                          <p className="text-xs text-muted-foreground">{sub.principal_qty.toFixed(6)} {token.symbol}</p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleUnsubscribe(sub.token)}
                        disabled={isSubmitting}
                        className="rounded-xl text-xs"
                      >
                        Withdraw
                      </Button>
                    </div>
                    
                    <div className="grid grid-cols-3 gap-2 text-center">
                      <div className="bg-secondary/50 rounded-xl p-2">
                        <p className="text-[10px] text-muted-foreground">Daily Yield</p>
                        <p className="text-sm font-semibold text-success">+{dailyYield.toFixed(6)}</p>
                      </div>
                      <div className="bg-secondary/50 rounded-xl p-2">
                        <p className="text-[10px] text-muted-foreground">Total Earned</p>
                        <p className="text-sm font-semibold">{sub.total_user_earned.toFixed(6)}</p>
                      </div>
                      <div className="bg-secondary/50 rounded-xl p-2">
                        <p className="text-[10px] text-muted-foreground">Value</p>
                        <p className="text-sm font-semibold">${earnedValue.toFixed(2)}</p>
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </section>
        )}

        {/* Available Tokens */}
        <section>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Coins className="w-4 h-4 text-accent" />
            Available for Earn
          </h3>
          
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="h-20 shimmer rounded-2xl" />
              ))}
            </div>
          ) : (
            <div className="space-y-3">
              {tokens.map((token) => {
                const holding = getHolding(token.symbol);
                const subscription = getSubscription(token.symbol);
                const isSubscribed = !!subscription;
                const hasHolding = holding && holding.total_qty > 0;
                
                return (
                  <motion.button
                    key={token.id}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      if (!isSubscribed && hasHolding) {
                        setSelectedToken(token);
                        setShowModal(true);
                      }
                    }}
                    disabled={isSubscribed || !hasHolding}
                    className={cn(
                      "w-full bg-card rounded-2xl p-4 shadow-card flex items-center justify-between transition-opacity",
                      (!hasHolding || isSubscribed) && "opacity-50"
                    )}
                  >
                    <div className="flex items-center gap-3">
                      <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                      <div className="text-left">
                        <p className="font-semibold">{token.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {hasHolding ? `${holding!.total_qty.toFixed(6)} ${token.symbol}` : 'No holdings'}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <div className="text-right">
                        <p className="text-sm font-semibold text-success">25% Daily</p>
                        <p className="text-xs text-muted-foreground">APY ~9,125%</p>
                      </div>
                      {!isSubscribed && hasHolding && (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                      {isSubscribed && (
                        <Check className="w-4 h-4 text-success" />
                      )}
                    </div>
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>

        {/* How It Works */}
        <section className="bg-card rounded-2xl p-4 shadow-card">
          <h3 className="font-semibold mb-3">How It Works</h3>
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                <Wallet className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="font-medium text-sm">1. Hold Crypto</p>
                <p className="text-xs text-muted-foreground">Deposit and hold crypto in your Crypto Pope wallet</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-accent/10 flex items-center justify-center flex-shrink-0">
                <Percent className="w-4 h-4 text-accent" />
              </div>
              <div>
                <p className="font-medium text-sm">2. Subscribe to Earn</p>
                <p className="text-xs text-muted-foreground">Activate daily yield on your holdings</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-success/10 flex items-center justify-center flex-shrink-0">
                <Gift className="w-4 h-4 text-success" />
              </div>
              <div>
                <p className="font-medium text-sm">3. Earn 25% Daily</p>
                <p className="text-xs text-muted-foreground">Receive 25% of your holdings every day (50% total - 25% to you, 25% to platform)</p>
              </div>
            </div>
          </div>
        </section>

        {/* Staking Leaderboard */}
        <StakingLeaderboard />
      </div>

      {/* Subscribe Modal */}
      <AnimatePresence>
        {showModal && selectedToken && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => !isSubmitting && setShowModal(false)}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl p-6 pb-safe max-w-lg mx-auto"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold">Subscribe to Earn</h3>
                <button
                  onClick={() => !isSubmitting && setShowModal(false)}
                  disabled={isSubmitting}
                  className="p-2 rounded-full hover:bg-secondary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="flex items-center gap-4 mb-6">
                <TokenIcon symbol={selectedToken.symbol} icon={selectedToken.icon} color={selectedToken.color} size="lg" />
                <div>
                  <p className="font-semibold text-lg">{selectedToken.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {getHolding(selectedToken.symbol)?.total_qty.toFixed(6)} {selectedToken.symbol} available
                  </p>
                </div>
              </div>

              <div className="bg-secondary/50 rounded-2xl p-4 mb-6">
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Daily Yield Rate</span>
                  <span className="font-semibold text-success">25%</span>
                </div>
                <div className="flex justify-between mb-2">
                  <span className="text-sm text-muted-foreground">Platform Fee</span>
                  <span className="font-medium">25%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Est. Daily Earn</span>
                  <span className="font-semibold">
                    +{((getHolding(selectedToken.symbol)?.total_qty || 0) * 0.25).toFixed(6)} {selectedToken.symbol}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => handleSubscribe(selectedToken)}
                disabled={isSubmitting}
                className="w-full h-14 rounded-2xl btn-accent text-base font-semibold"
              >
                {isSubmitting ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <>
                    <Gift className="w-5 h-5 mr-2" />
                    Start Earning
                  </>
                )}
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <SecondaryNav />
    </PullToRefresh>
  );
}
