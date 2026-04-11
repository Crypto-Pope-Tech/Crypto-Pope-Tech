import { useState, useEffect, useCallback, useMemo } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, Eye, EyeOff, Gift, Users, Bot, UserPlus, Send, Repeat, Wallet, Bell } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Sparkline } from '@/components/Sparkline';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { UserAvatar } from '@/components/UserAvatar';
import { PullToRefresh } from '@/components/PullToRefresh';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import { 
  fetchTokens, 
  fetchUserWallet,
  fetchWalletHoldings,
  fetchPortfolioValue, 
  fetchTrendingTraders,
  type Token, 
  type WalletHolding,
  type Profile,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

interface HomePageProps {
  onNavigate: (tab: string, data?: any) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

const fadeUp = {
  initial: { opacity: 0, y: 16 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: [0.25, 0.46, 0.45, 0.94] as const },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.06 } },
};

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function HomePage({ onNavigate, onToast }: HomePageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [portfolio, setPortfolio] = useState({ totalValue: 0, change24h: 0, changePercent: 0 });
  const [traders, setTraders] = useState<Profile[]>([]);
  const [showBalance, setShowBalance] = useState(true);
  
  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const wallet = await fetchUserWallet(user.id);
      if (!wallet) { setIsLoading(false); return; }
      const [tokensData, holdingsData, portfolioData, tradersData] = await Promise.all([
        fetchTokens(),
        fetchWalletHoldings(wallet.id),
        fetchPortfolioValue(wallet.id),
        fetchTrendingTraders(),
      ]);
      setTokens(tokensData);
      setHoldings(holdingsData);
      setPortfolio(portfolioData);
      setTraders(tradersData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => 
      t.symbol.toLowerCase() === token.toLowerCase() ? { ...t, price, change24h } : t
    ));
  }, []));

  const handleRefresh = useCallback(async () => {
    await loadData();
    onToast('Updated', 'success');
  }, [loadData, onToast]);
  
  const isPositive = portfolio.changePercent >= 0;
  
  const portfolioSparkline = useMemo(() => {
    if (tokens.length === 0) return [];
    return tokens[0].sparkline.map((_, i) => 
      holdings.reduce((sum, holding) => {
        const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
        if (!token) return sum;
        return sum + (token.sparkline[i] || token.price) * holding.total_qty;
      }, 0)
    );
  }, [tokens, holdings]);

  const quickActions = [
    { icon: ArrowDownToLine, label: 'Deposit', to: '/app/deposit', gradient: 'gradient-green' },
    { icon: ArrowUpFromLine, label: 'Withdraw', to: '/app/withdraw', gradient: 'gradient-blue' },
    { icon: Send, label: 'Send', to: '/app/transfer', gradient: 'gradient-purple' },
    { icon: Repeat, label: 'Swap', to: '/app/swap', gradient: 'gradient-orange' },
  ];

  const services = [
    { icon: Gift, label: 'Earn 25%', to: '/app/earn', desc: 'Passive yield' },
    { icon: Users, label: 'Copy Trade', to: '/app/copy-trading', desc: 'Follow top traders' },
    { icon: Bot, label: 'AI Chat', to: '/app/assistant', desc: 'Smart assistant' },
    { icon: Bot, label: 'Trade Bot', to: '/app/trading-bot', desc: 'Automated trading' },
    { icon: UserPlus, label: 'Refer', to: '/app/referrals', desc: 'Earn bonuses' },
    { icon: Wallet, label: 'Wallet', action: () => onNavigate('wallet'), desc: 'Manage assets' },
  ];

  const displayName = user?.email?.split('@')[0] || 'Trader';
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-md pt-safe">
        <div className="flex items-center justify-between px-5 h-14 max-w-lg mx-auto">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-semibold text-xs">CP</span>
            </div>
            <span className="font-semibold text-sm">Crypto Pope</span>
          </div>
          <Link to="/app/notifications" className="relative p-2 rounded-xl hover:bg-secondary/60 transition-colors">
            <Bell className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
            <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-primary" />
          </Link>
        </div>
      </header>

      <AnnouncementBanner />

      <div className="px-5 pt-2 pb-24 space-y-5 max-w-lg mx-auto">
        {/* Greeting */}
        <motion.div {...fadeUp}>
          <h1 className="text-xl font-semibold">{getGreeting()}, <span className="gradient-text">{displayName}</span></h1>
          <p className="text-xs text-muted-foreground mt-0.5">{today}</p>
        </motion.div>

        {/* Portfolio Card */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <div key="skeleton" className="gradient-portfolio rounded-2xl p-5 space-y-3">
              <div className="h-3 w-24 shimmer rounded" />
              <div className="h-8 w-40 shimmer rounded" />
              <div className="h-3 w-28 shimmer rounded" />
              <div className="h-12 w-full shimmer rounded" />
            </div>
          ) : (
            <motion.div key="content" {...fadeUp} className="gradient-portfolio rounded-2xl p-5 relative overflow-hidden">
              {/* Subtle background glow */}
              <div className="absolute -top-20 -right-20 w-40 h-40 rounded-full bg-primary/5 blur-3xl" />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Total Portfolio</span>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1.5 rounded-lg hover:bg-secondary/30 transition-colors"
                  >
                    {showBalance ? <Eye className="w-4 h-4 text-muted-foreground" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                  </button>
                </div>
                
                <h2 className="text-3xl font-bold tabular-nums tracking-tight text-foreground">
                  {showBalance 
                    ? `$${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : '••••••'
                  }
                </h2>
                
                <div className="flex items-center gap-2 mt-1 mb-3">
                  <span className={cn(
                    "text-sm font-medium tabular-nums flex items-center gap-1",
                    isPositive ? "text-success" : "text-destructive"
                  )}>
                    {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                    {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                  </span>
                  <span className="text-xs text-muted-foreground">
                    {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                  </span>
                </div>
                
                <div className="h-12 w-full">
                  <Sparkline 
                    data={portfolioSparkline} 
                    width={320} 
                    height={48} 
                    color={isPositive ? 'hsl(158, 64%, 52%)' : 'hsl(0, 72%, 51%)'}
                  />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Actions */}
        <motion.div className="grid grid-cols-4 gap-2.5" variants={stagger} initial="initial" animate="animate">
          {quickActions.map((action) => (
            <Link key={action.label} to={action.to}>
              <motion.div
                variants={fadeUp}
                whileTap={{ scale: 0.93 }}
                className="flex flex-col items-center gap-2 py-3"
              >
                <div className={cn("w-12 h-12 rounded-2xl flex items-center justify-center", action.gradient)}>
                  <action.icon className="w-5 h-5 text-white" strokeWidth={1.8} />
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">{action.label}</span>
              </motion.div>
            </Link>
          ))}
        </motion.div>

        {/* Live Rates */}
        {tokens.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Live Rates</h3>
              <span className="text-[10px] text-muted-foreground/60">Auto-refresh 60s</span>
            </div>
            <div className="flex gap-2.5 overflow-x-auto scrollbar-hide -mx-5 px-5 pb-1">
              {tokens.slice(0, 5).map((token, i) => {
                const tokenPositive = token.change24h >= 0;
                return (
                  <motion.button
                    key={token.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('trade')}
                    className="flex-shrink-0 w-[130px] rounded-2xl p-3.5 bg-card border border-border/60 hover:border-primary/20 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="sm" />
                      <span className="text-sm font-semibold">{token.symbol}</span>
                    </div>
                    <p className="text-base font-bold tabular-nums">
                      ${token.price >= 1000 
                        ? `${(token.price / 1000000).toFixed(1)}M` 
                        : token.price >= 1 
                          ? token.price.toLocaleString(undefined, { maximumFractionDigits: 0 })
                          : token.price.toFixed(2)
                      }
                    </p>
                    <div className="flex items-center gap-1 mt-1">
                      <span className={cn("text-xs font-medium tabular-nums", tokenPositive ? "text-success" : "text-destructive")}>
                        {tokenPositive ? '▲' : '▼'} {Math.abs(token.change24h).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-6">
                      <Sparkline 
                        data={token.sparkline} 
                        width={100} 
                        height={24} 
                        color={tokenPositive ? 'hsl(158, 64%, 52%)' : 'hsl(0, 72%, 51%)'}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        )}

        {/* Quick Actions Cards */}
        <section>
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-2.5">
            {services.slice(0, 4).map((svc, i) => {
              const gradients = ['gradient-green', 'gradient-blue', 'gradient-purple', 'gradient-orange'];
              const content = (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  whileTap={{ scale: 0.97 }}
                  className={cn("rounded-2xl p-4 flex items-start gap-3", gradients[i])}
                >
                  <div className="w-10 h-10 rounded-xl bg-white/15 flex items-center justify-center flex-shrink-0">
                    <svc.icon className="w-5 h-5 text-white" strokeWidth={1.8} />
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{svc.label}</p>
                    <p className="text-[10px] text-white/70">{svc.desc}</p>
                  </div>
                </motion.div>
              );
              if (svc.to) return <Link key={svc.label} to={svc.to}>{content}</Link>;
              return <button key={svc.label} onClick={svc.action} className="text-left">{content}</button>;
            })}
          </div>
          
          {/* Remaining services as compact row */}
          <div className="grid grid-cols-2 gap-2.5 mt-2.5">
            {services.slice(4).map((svc) => {
              const content = (
                <motion.div
                  whileTap={{ scale: 0.97 }}
                  className="rounded-xl p-3 bg-card border border-border/60 flex items-center gap-2.5 hover:border-primary/20 transition-colors"
                >
                  <svc.icon className="w-4 h-4 text-primary" strokeWidth={1.8} />
                  <span className="text-xs font-medium">{svc.label}</span>
                </motion.div>
              );
              if (svc.to) return <Link key={svc.label} to={svc.to}>{content}</Link>;
              return <button key={svc.label} onClick={svc.action} className="text-left w-full">{content}</button>;
            })}
          </div>
        </section>

        {/* Live Ticker */}
        <LiveActivityTicker />
        
        {/* Assets */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-semibold">Your Assets</h3>
            <button onClick={() => onNavigate('wallet')} className="text-primary text-xs font-medium flex items-center gap-0.5">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          
          <div className="space-y-1.5">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)
            ) : holdings.length === 0 ? (
              <div className="text-center py-12 rounded-2xl bg-card border border-border/50">
                <div className="w-14 h-14 mx-auto mb-3 rounded-2xl gradient-green flex items-center justify-center">
                  <Wallet className="w-6 h-6 text-white" />
                </div>
                <p className="text-sm font-medium mb-1">No assets yet</p>
                <p className="text-xs text-muted-foreground mb-3">Start your portfolio today</p>
                <Link to="/app/deposit" className="text-primary text-sm font-semibold">Make a deposit →</Link>
              </div>
            ) : (
              holdings.slice(0, 5).map((holding, index) => {
                const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
                if (!token) return null;
                const value = holding.total_qty * token.price;
                const isTokenPositive = token.change24h >= 0;
                
                return (
                  <motion.button
                    key={holding.token}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: index * 0.04 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('wallet', { tokenId: token.id })}
                    className="w-full flex items-center gap-3 py-3 px-3 rounded-xl bg-card border border-border/40 hover:border-primary/20 transition-colors"
                  >
                    <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                    
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-semibold">{token.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>

                    <div className="w-14 h-8 mr-2">
                      <Sparkline data={token.sparkline} width={56} height={32} color={isTokenPositive ? 'hsl(158,64%,52%)' : 'hsl(0,72%,51%)'} />
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm font-semibold tabular-nums">
                        ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                      <p className={cn("text-xs tabular-nums font-medium", isTokenPositive ? "text-success" : "text-destructive")}>
                        {isTokenPositive ? '+' : ''}{token.change24h.toFixed(2)}%
                      </p>
                    </div>
                  </motion.button>
                );
              })
            )}
          </div>
        </section>

        {/* Top Traders */}
        {traders.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold">Top Traders</h3>
              <button onClick={() => onNavigate('feed')} className="text-primary text-xs font-medium flex items-center gap-0.5">
                See All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-5 px-5 pb-1">
              {traders.slice(0, 5).map((trader, i) => (
                <motion.div
                  key={trader.id}
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: i * 0.04 }}
                  className="flex-shrink-0 w-20 text-center"
                >
                  <UserAvatar 
                    initials={trader.display_name?.substring(0, 2).toUpperCase() || 'U'} 
                    size="md" 
                    className="mx-auto" 
                  />
                  <p className="text-[11px] font-medium mt-1.5 truncate">{trader.display_name || 'User'}</p>
                </motion.div>
              ))}
            </div>
          </section>
        )}
      </div>
    </PullToRefresh>
  );
}
