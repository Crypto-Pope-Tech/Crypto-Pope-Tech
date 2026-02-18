import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Users, TrendingUp, Copy, Check, X, Star, Trophy, Plus, Loader2 } from 'lucide-react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface Trader {
  id: string;
  user_id: string;
  display_name: string;
  total_profit: number;
  win_rate: number;
  total_trades: number;
  followers_count: number;
  is_active: boolean;
}

interface CopyTradingPageProps {
  onToast?: (message: string, type?: 'success' | 'error') => void;
}

export function CopyTradingPage({ onToast }: CopyTradingPageProps) {
  const { user } = useAuth();
  const [traders, setTraders] = useState<Trader[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrader, setSelectedTrader] = useState<Trader | null>(null);
  const [copyAmount, setCopyAmount] = useState('100');
  const [isSubscribing, setIsSubscribing] = useState(false);
  const [mySubscriptions, setMySubscriptions] = useState<string[]>([]);
  const [isTrader, setIsTrader] = useState(false);
  const [isRegistering, setIsRegistering] = useState(false);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [traderName, setTraderName] = useState('');

  useEffect(() => {
    loadTraders();
    if (user) {
      loadMySubscriptions();
      checkIfTrader();
    }
  }, [user]);

  const checkIfTrader = async () => {
    if (!user) return;
    const { data } = await supabase
      .from('copy_traders')
      .select('id')
      .eq('user_id', user.id)
      .single();
    setIsTrader(!!data);
  };

  const loadTraders = async () => {
    const { data } = await supabase
      .from('copy_traders')
      .select('*')
      .eq('is_active', true)
      .order('total_profit', { ascending: false });
    
    if (data) setTraders(data);
    setLoading(false);
  };

  const loadMySubscriptions = async () => {
    if (!user) return;
    
    const { data: wallet } = await supabase
      .from('wallets')
      .select('id')
      .eq('user_id', user.id)
      .single();
    
    if (wallet) {
      const { data } = await supabase
        .from('copy_subscriptions')
        .select('trader_id')
        .eq('follower_wallet_id', wallet.id)
        .eq('is_active', true);
      
      if (data) setMySubscriptions(data.map(s => s.trader_id));
    }
  };

  const handleBecomeTrader = async () => {
    if (!user || !traderName.trim()) return;
    
    setIsRegistering(true);
    try {
      const { error } = await supabase.from('copy_traders').insert({
        user_id: user.id,
        display_name: traderName.trim(),
        is_active: true,
        total_profit: 0,
        win_rate: 0,
        total_trades: 0,
        followers_count: 0,
      });

      if (error) throw error;

      setIsTrader(true);
      setShowRegisterModal(false);
      onToast?.('You are now a copy trader!', 'success');
      loadTraders();
    } catch (error) {
      onToast?.('Failed to register as trader', 'error');
    } finally {
      setIsRegistering(false);
    }
  };

  const handleCopyTrader = async () => {
    if (!user || !selectedTrader) return;
    
    setIsSubscribing(true);
    try {
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!wallet) throw new Error('Wallet not found');

      await supabase.from('copy_subscriptions').insert({
        follower_wallet_id: wallet.id,
        trader_id: selectedTrader.id,
        copy_amount: parseFloat(copyAmount),
        is_active: true
      });

      await supabase
        .from('copy_traders')
        .update({ followers_count: selectedTrader.followers_count + 1 })
        .eq('id', selectedTrader.id);

      setMySubscriptions([...mySubscriptions, selectedTrader.id]);
      onToast?.(`Now copying ${selectedTrader.display_name}!`, 'success');
      setSelectedTrader(null);
      loadTraders();
    } catch (error) {
      onToast?.('Failed to subscribe', 'error');
    } finally {
      setIsSubscribing(false);
    }
  };

  const handleStopCopying = async (traderId: string) => {
    if (!user) return;
    
    const { data: wallet } = await supabase
      .from('wallets')
      .select('id')
      .eq('user_id', user.id)
      .single();
    
    if (wallet) {
      await supabase
        .from('copy_subscriptions')
        .update({ is_active: false })
        .eq('follower_wallet_id', wallet.id)
        .eq('trader_id', traderId);
      
      setMySubscriptions(mySubscriptions.filter(id => id !== traderId));
      onToast?.('Stopped copying trader', 'success');
      loadTraders();
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <TopBar title="Copy Trading" />
      
      <div className="px-4 py-4 space-y-6 max-w-lg mx-auto pb-28">
        {/* Header */}
        <div className="card-elevated p-4">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-12 h-12 rounded-xl bg-accent/20 flex items-center justify-center">
              <Users className="w-6 h-6 text-accent" />
            </div>
            <div>
              <h2 className="font-semibold text-foreground">Copy Top Traders</h2>
              <p className="text-sm text-muted-foreground">
                Automatically mirror trades from experts
              </p>
            </div>
          </div>
        </div>

        {/* Become a Copy Trader */}
        {!isTrader && user && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="card-elevated p-4 border-2 border-dashed border-accent/30"
          >
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <Trophy className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-foreground">Become a Copy Trader</h3>
                <p className="text-xs text-muted-foreground">
                  Share your trades and earn followers
                </p>
              </div>
            </div>
            <Button
              onClick={() => setShowRegisterModal(true)}
              className="w-full btn-accent"
              size="sm"
            >
              <Plus className="w-4 h-4 mr-2" />
              Register as Trader
            </Button>
          </motion.div>
        )}

        {isTrader && (
          <div className="card-elevated p-4 bg-accent/5 border border-accent/20">
            <div className="flex items-center gap-2">
              <Check className="w-5 h-5 text-accent" />
              <p className="text-sm font-medium text-accent">You're registered as a copy trader</p>
            </div>
          </div>
        )}

        {/* Traders List */}
        <div className="space-y-3">
          <h3 className="text-sm font-medium text-muted-foreground">Top Performers</h3>
          
          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3].map(i => (
                <div key={i} className="shimmer h-24 rounded-xl" />
              ))}
            </div>
          ) : traders.length === 0 ? (
            <div className="card-elevated p-8 text-center">
              <Trophy className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
              <p className="text-muted-foreground">No traders available yet</p>
              <p className="text-sm text-muted-foreground/70 mt-1">
                Be the first to register as a copy trader!
              </p>
            </div>
          ) : (
            traders.map((trader, index) => {
              const isCopying = mySubscriptions.includes(trader.id);
              const isMe = trader.user_id === user?.id;
              
              return (
                <motion.div
                  key={trader.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  className="card-interactive p-4"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-accent to-primary flex items-center justify-center text-accent-foreground font-bold">
                          {trader.display_name?.charAt(0) || '?'}
                        </div>
                        {index < 3 && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-warning flex items-center justify-center">
                            <Star className="w-3 h-3 text-warning-foreground" />
                          </div>
                        )}
                      </div>
                      <div>
                        <p className="font-medium text-foreground">
                          {trader.display_name || 'Anonymous'}
                          {isMe && <span className="text-xs text-accent ml-1">(You)</span>}
                        </p>
                        <div className="flex items-center gap-3 text-xs">
                          <span className={cn(
                            "font-medium",
                            trader.total_profit >= 0 ? "text-success" : "text-destructive"
                          )}>
                            {trader.total_profit >= 0 ? '+' : ''}{trader.total_profit.toFixed(2)}%
                          </span>
                          <span className="text-muted-foreground">
                            {trader.win_rate.toFixed(0)}% win
                          </span>
                          <span className="text-muted-foreground">
                            {trader.followers_count} followers
                          </span>
                        </div>
                      </div>
                    </div>
                    
                    {isMe ? (
                      <span className="text-xs px-2 py-1 rounded-lg bg-accent/10 text-accent">You</span>
                    ) : isCopying ? (
                      <button
                        onClick={() => handleStopCopying(trader.id)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-sm font-medium"
                      >
                        <X className="w-4 h-4" />
                        Stop
                      </button>
                    ) : (
                      <button
                        onClick={() => setSelectedTrader(trader)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-accent text-accent-foreground text-sm font-medium"
                      >
                        <Copy className="w-4 h-4" />
                        Copy
                      </button>
                    )}
                  </div>
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Copy Modal */}
      <AnimatePresence>
        {selectedTrader && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
              onClick={() => setSelectedTrader(null)}
            />
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-6 pb-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold">Copy {selectedTrader.display_name}</h3>
                <button
                  onClick={() => setSelectedTrader(null)}
                  className="p-2 hover:bg-muted rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    Copy Amount (USD)
                  </label>
                  <input
                    type="number"
                    value={copyAmount}
                    onChange={(e) => setCopyAmount(e.target.value)}
                    className="w-full px-4 py-3 bg-secondary rounded-xl text-foreground"
                    placeholder="Enter amount"
                  />
                </div>

                <div className="bg-secondary/50 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Win Rate</span>
                    <span className="text-foreground">{selectedTrader.win_rate.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Profit</span>
                    <span className={selectedTrader.total_profit >= 0 ? "text-success" : "text-destructive"}>
                      {selectedTrader.total_profit >= 0 ? '+' : ''}{selectedTrader.total_profit.toFixed(2)}%
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Total Trades</span>
                    <span className="text-foreground">{selectedTrader.total_trades}</span>
                  </div>
                </div>

                <button
                  onClick={handleCopyTrader}
                  disabled={isSubscribing || !copyAmount}
                  className="w-full py-4 rounded-xl bg-accent text-accent-foreground font-semibold disabled:opacity-50"
                >
                  {isSubscribing ? 'Setting up...' : 'Start Copying'}
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* Register as Trader Modal */}
      <AnimatePresence>
        {showRegisterModal && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
              onClick={() => setShowRegisterModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-6 pb-8"
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold">Become a Copy Trader</h3>
                <button
                  onClick={() => setShowRegisterModal(false)}
                  className="p-2 hover:bg-muted rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-sm text-muted-foreground mb-2 block">
                    Trader Display Name
                  </label>
                  <input
                    type="text"
                    value={traderName}
                    onChange={(e) => setTraderName(e.target.value)}
                    className="w-full px-4 py-3 bg-secondary rounded-xl text-foreground"
                    placeholder="e.g. CryptoKing"
                    maxLength={30}
                  />
                </div>

                <div className="bg-secondary/50 rounded-xl p-4 text-sm text-muted-foreground space-y-2">
                  <p>• Your trades will be visible to followers</p>
                  <p>• Followers can automatically copy your trades</p>
                  <p>• Build your reputation with consistent results</p>
                </div>

                <Button
                  onClick={handleBecomeTrader}
                  disabled={isRegistering || !traderName.trim()}
                  className="w-full h-12 btn-accent"
                >
                  {isRegistering ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                      Registering...
                    </>
                  ) : (
                    'Register as Copy Trader'
                  )}
                </Button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <SecondaryNav />
    </div>
  );
}
