import { useState, useEffect, useCallback, useMemo } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, Eye, EyeOff, Gift, Users, Bot, UserPlus, Send, Repeat, Wallet, Bell, Sparkles, RefreshCw } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Sparkline } from '@/components/Sparkline';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { UserAvatar } from '@/components/UserAvatar';
import { PullToRefresh } from '@/components/PullToRefresh';
import { CPLogo } from '@/components/ui/TopBar';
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
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] as const },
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

// SVG trend illustration for portfolio card
function TrendIllustration() {
  return (
    <svg viewBox="0 0 200 80" fill="none" className="absolute bottom-0 right-0 w-32 h-16 opacity-20">
      <defs>
        <linearGradient id="trendFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="hsl(43, 90%, 55%)" stopOpacity="0.3"/>
          <stop offset="100%" stopColor="hsl(43, 90%, 55%)" stopOpacity="0"/>
        </linearGradient>
      </defs>
      <path d="M0 60 Q30 50 50 45 T100 30 T150 20 T200 10 L200 80 L0 80 Z" fill="url(#trendFill)"/>
      <path d="M0 60 Q30 50 50 45 T100 30 T150 20 T200 10" stroke="hsl(43, 90%, 55%)" strokeWidth="1.5" strokeLinecap="round" fill="none"/>
    </svg>
  );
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
    { icon: ArrowDownToLine, label: 'Deposit', to: '/app/deposit', color: 'text-success', bg: 'bg-success/10' },
    { icon: ArrowUpFromLine, label: 'Withdraw', to: '/app/withdraw', color: 'text-primary', bg: 'bg-primary/10' },
    { icon: Send, label: 'Send', to: '/app/transfer', color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { icon: Repeat, label: 'Swap', to: '/app/swap', color: 'text-purple-400', bg: 'bg-purple-400/10' },
  ];

  const services = [
    { icon: Gift, label: 'Earn Yield', to: '/app/earn', desc: 'Passive income', color: 'text-success', bg: 'bg-success/10' },
    { icon: Users, label: 'Copy Trade', to: '/app/copy-trading', desc: 'Follow experts', color: 'text-primary', bg: 'bg-primary/10' },
    { icon: Bot, label: 'AI Assistant', to: '/app/assistant', desc: 'Smart insights', color: 'text-blue-400', bg: 'bg-blue-400/10' },
    { icon: UserPlus, label: 'Refer & Earn', to: '/app/referrals', desc: 'Invite friends', color: 'text-purple-400', bg: 'bg-purple-400/10' },
  ];

  const displayName = user?.email?.split('@')[0] || 'Trader';
  const today = new Date().toLocaleDateString('en-US', { weekday: 'long', day: 'numeric', month: 'short' });
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background relative">
      {/* Atmospheric background */}
      <div className="bg-atmosphere" />
      
      {/* Top Bar */}
      <header className="sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/30 pt-safe">
        <div className="flex items-center justify-between px-5 h-14 max-w-lg mx-auto">
          <div className="flex items-center gap-2">
            <CPLogo size={28} />
            <span className="font-display font-semibold text-sm tracking-tight">Crypto Pope</span>
          </div>
          <div className="flex items-center gap-1">
            <Link to="/app/notifications" className="relative p-2 rounded-lg hover:bg-secondary/60 transition-colors">
              <Bell className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
              <span className="absolute top-1.5 right-1.5 w-[7px] h-[7px] rounded-full bg-destructive" />
            </Link>
            <button onClick={() => onNavigate('profile')} className="ml-1 w-8 h-8 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center">
              <span className="font-display text-xs font-semibold text-primary">{displayName.substring(0, 2).toUpperCase()}</span>
            </button>
          </div>
        </div>
      </header>

      <AnnouncementBanner />

      <div className="px-5 pt-4 pb-24 space-y-6 max-w-lg mx-auto relative z-10">
        {/* Greeting */}
        <motion.div {...fadeUp}>
          <h1 className="font-display text-xl font-semibold tracking-tight">{getGreeting()}, <span className="gradient-text">{displayName}</span></h1>
          <p className="text-xs text-muted-foreground mt-0.5">{today}</p>
        </motion.div>

        {/* Portfolio Card */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <div key="skeleton" className="gradient-portfolio rounded-2xl p-5 space-y-3 glow-gold">
              <div className="h-3 w-24 shimmer rounded" />
              <div className="h-8 w-40 shimmer rounded" />
              <div className="h-3 w-28 shimmer rounded" />
              <div className="h-12 w-full shimmer rounded" />
            </div>
          ) : (
            <motion.div key="content" {...fadeUp} className="gradient-portfolio rounded-2xl p-5 relative overflow-hidden glow-gold">
              <TrendIllustration />
              
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-1.5">
                  <span className="section-label">Total Portfolio</span>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1 rounded-md hover:bg-secondary/30 transition-colors"
                  >
                    {showBalance ? <Eye className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} /> : <EyeOff className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />}
                  </button>
                </div>
                
                <h2 className="font-display text-[38px] font-bold tabular-nums tracking-tight leading-none">
                  {showBalance 
                    ? <>
                        <span className="text-primary text-xl font-light align-top mr-0.5">$</span>
                        {portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </>
                    : '••••••'
                  }
                </h2>
                
                <div className="flex items-center gap-3 mt-2 mb-3">
                  <span className={cn(
                    "text-sm font-medium tabular-nums flex items-center gap-1",
                    isPositive ? "text-success" : "text-destructive"
                  )}>
                    {isPositive ? <TrendingUp className="w-3.5 h-3.5" strokeWidth={1.5} /> : <TrendingDown className="w-3.5 h-3.5" strokeWidth={1.5} />}
                    {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                  </span>
                  <span className="text-xs text-muted-foreground font-mono">
                    {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                  </span>
                </div>

                <div className="border-t border-border/20 pt-3 mt-1 flex items-center justify-between">
                  <div className="h-10 flex-1 mr-4">
                    <Sparkline 
                      data={portfolioSparkline} 
                      width={200} 
                      height={40} 
                      color={isPositive ? 'hsl(152, 60%, 48%)' : 'hsl(348, 90%, 50%)'}
                    />
                  </div>
                  <div className="flex gap-2">
                    <Link to="/app/deposit">
                      <motion.button whileTap={{ scale: 0.95 }} className="h-9 px-4 rounded-full bg-primary text-primary-foreground text-xs font-semibold shadow-gold">
                        + Add
                      </motion.button>
                    </Link>
                    <Link to="/app/withdraw">
                      <motion.button whileTap={{ scale: 0.95 }} className="h-9 px-4 rounded-full border border-border text-xs font-medium hover:border-primary/25">
                        ↑ Sell
                      </motion.button>
                    </Link>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Live Rates */}
        {tokens.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-3">
              <span className="section-label">Live Rates</span>
              <span className="text-[10px] text-muted-foreground/50">Auto-refresh 60s</span>
            </div>
            <div className="flex gap-2 overflow-x-auto scrollbar-hide -mx-5 px-5 pb-1">
              {tokens.slice(0, 6).map((token, i) => {
                const tokenPositive = token.change24h >= 0;
                return (
                  <motion.button
                    key={token.id}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.04 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => onNavigate('trade')}
                    className="flex-shrink-0 w-[130px] rounded-xl p-3 bg-card border border-border/60 hover:border-primary/20 transition-colors"
                  >
                    <div className="flex items-center gap-2 mb-2">
                      <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="sm" />
                      <span className="text-xs font-mono font-medium text-muted-foreground">{token.symbol}</span>
                    </div>
                    <p className="font-display text-[15px] font-semibold tabular-nums">
                      ${token.price >= 1000 
                        ? `${(token.price / 1000000).toFixed(1)}M` 
                        : token.price >= 1 
                          ? token.price.toLocaleString(undefined, { maximumFractionDigits: 0 })
                          : token.price.toFixed(2)
                      }
                    </p>
                    <div className="flex items-center justify-between mt-1.5">
                      <span className={cn("text-[11px] font-medium tabular-nums", tokenPositive ? "text-success" : "text-destructive")}>
                        {tokenPositive ? '▲' : '▼'} {Math.abs(token.change24h).toFixed(1)}%
                      </span>
                    </div>
                    <div className="mt-2 h-6">
                      <Sparkline 
                        data={token.sparkline} 
                        width={100} 
                        height={24} 
                        color={tokenPositive ? 'hsl(152, 60%, 48%)' : 'hsl(348, 90%, 50%)'}
                      />
                    </div>
                  </motion.button>
                );
              })}
            </div>
          </section>
        )}

        {/* Quick Actions */}
        <section>
          <span className="section-label mb-3 block">Quick Actions</span>
          <div className="grid grid-cols-2 gap-2.5">
            {services.map((svc, i) => (
              <Link key={svc.label} to={svc.to}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04 }}
                  whileTap={{ scale: 0.97 }}
                  className="rounded-xl p-3.5 bg-card border border-border/60 hover:border-primary/20 transition-colors flex items-center gap-3"
                >
                  <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0", svc.bg)}>
                    <svc.icon className={cn("w-[18px] h-[18px]", svc.color)} strokeWidth={1.5} />
                  </div>
                  <div>
                    <p className="text-sm font-medium">{svc.label}</p>
                    <p className="text-[11px] text-muted-foreground">{svc.desc}</p>
                  </div>
                </motion.div>
              </Link>
            ))}
          </div>
        </section>

        {/* Circular Quick Actions */}
        <motion.div className="flex justify-around py-2" variants={stagger} initial="initial" animate="animate">
          {quickActions.map((action) => (
            <Link key={action.label} to={action.to}>
              <motion.div
                variants={fadeUp}
                whileTap={{ scale: 0.93 }}
                className="flex flex-col items-center gap-1.5"
              >
                <div className={cn("w-12 h-12 rounded-full flex items-center justify-center border border-border/60", action.bg)}>
                  <action.icon className={cn("w-5 h-5", action.color)} strokeWidth={1.5} />
                </div>
                <span className="text-[10px] text-muted-foreground font-medium">{action.label}</span>
              </motion.div>
            </Link>
          ))}
        </motion.div>

        {/* Live Ticker */}
        <LiveActivityTicker />

        {/* Market Pulse — unique visual section */}
        <section>
          <span className="section-label mb-3 block">Market Pulse</span>
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'BTC Dom', value: '52.4%', color: 'text-primary', bg: 'bg-primary/8' },
              { label: 'Fear/Greed', value: '68', color: 'text-success', bg: 'bg-success/8' },
              { label: '24h Vol', value: '$94B', color: 'text-blue-400', bg: 'bg-blue-400/8' },
            ].map((stat) => (
              <div key={stat.label} className={cn("rounded-xl p-3 border border-border/40 text-center", stat.bg)}>
                <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">{stat.label}</p>
                <p className={cn("font-display text-lg font-bold tabular-nums mt-0.5", stat.color)}>{stat.value}</p>
              </div>
            ))}
          </div>
        </section>

        {/* AI Insight Card */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-xl p-4 bg-card border border-primary/12"
        >
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-primary pulse-glow" strokeWidth={1.5} />
              <span className="section-label text-primary">AI Insight</span>
            </div>
            <span className="text-[10px] text-muted-foreground">Daily</span>
          </div>
          <p className="text-[13px] text-muted-foreground leading-relaxed">
            Market sentiment is cautiously optimistic. BTC holding above key support levels with increasing volume.
          </p>
          <div className="flex justify-end mt-2">
            <button className="flex items-center gap-1 text-primary text-xs font-medium hover:opacity-80 transition-opacity">
              <RefreshCw className="w-3 h-3" strokeWidth={1.5} />
              Refresh
            </button>
          </div>
        </motion.div>
        
        {/* Assets */}
        <section>
          <div className="flex items-center justify-between mb-2">
            <span className="section-label">Your Assets</span>
            <button onClick={() => onNavigate('wallet')} className="text-primary text-xs font-medium flex items-center gap-0.5">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          
          <div>
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 shimmer rounded-xl mb-1" />)
            ) : holdings.length === 0 ? (
              <div className="text-center py-12 rounded-xl bg-card border border-border/50">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-primary/10 flex items-center justify-center">
                  <Wallet className="w-5 h-5 text-primary" strokeWidth={1.5} />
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
                    className="w-full flex items-center gap-3 py-3.5 border-b border-border/40 last:border-0"
                  >
                    <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                    
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium">{token.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>

                    <div className="w-14 h-7 mr-1">
                      <Sparkline data={token.sparkline} width={56} height={28} color={isTokenPositive ? 'hsl(152,60%,48%)' : 'hsl(348,90%,50%)'} />
                    </div>
                    
                    <div className="text-right">
                      <p className="font-display text-sm font-semibold tabular-nums">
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
              <span className="section-label">Top Traders</span>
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
