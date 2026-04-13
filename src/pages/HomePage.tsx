import { useState, useEffect, useCallback } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { EmptyState } from '@/components/EmptyState';
import { CryptoIcon } from '@/components/CryptoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, BarChart3, Eye, EyeOff, Gift, Users, RefreshCw, Bot, HelpCircle, Settings, Bell, Shield, ArrowDownUp, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { Sparkline } from '@/components/Sparkline';
import { UserAvatar } from '@/components/UserAvatar';
import { PortfolioSkeleton, PostSkeleton } from '@/components/VaultSkeleton';
import { PullToRefresh } from '@/components/PullToRefresh';
import { PriceTicker } from '@/components/PriceTicker';
import { FearGreedIndex, TrendingTokens, PortfolioPerformance, MarketOverview } from '@/components/widgets';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import { 
  fetchTokens, 
  fetchUserWallet,
  fetchWalletHoldings,
  fetchPortfolioValue, 
  fetchPosts,
  fetchTrendingTraders,
  type Token, 
  type WalletHolding,
  type Post,
  type Profile,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

interface HomePageProps {
  onNavigate: (tab: string, data?: any) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

const quickActions = [
  { label: 'Deposit', icon: ArrowUpFromLine, to: '/app/deposit', gradient: 'from-emerald-500/20 to-emerald-600/5', iconColor: 'text-emerald-400' },
  { label: 'Withdraw', icon: ArrowDownToLine, to: '/app/withdraw', gradient: 'from-blue-500/20 to-blue-600/5', iconColor: 'text-blue-400' },
  { label: 'Swap', icon: ArrowDownUp, to: '/app/swap', gradient: 'from-violet-500/20 to-violet-600/5', iconColor: 'text-violet-400' },
  { label: 'Transfer', icon: RefreshCw, to: '/app/transfer', gradient: 'from-cyan-500/20 to-cyan-600/5', iconColor: 'text-cyan-400' },
  { label: 'Earn 25%', icon: Gift, to: '/app/earn', gradient: 'from-amber-500/20 to-amber-600/5', iconColor: 'text-amber-400' },
  { label: 'Copy Trade', icon: Users, to: '/app/copy-trading', gradient: 'from-orange-500/20 to-orange-600/5', iconColor: 'text-orange-400' },
  { label: 'AI Chat', icon: Bot, to: '/app/assistant', gradient: 'from-pink-500/20 to-pink-600/5', iconColor: 'text-pink-400' },
  { label: 'Refer', icon: UserPlus, to: '/app/referrals', gradient: 'from-green-500/20 to-green-600/5', iconColor: 'text-green-400' },
];

export function HomePage({ onNavigate, onToast }: HomePageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [portfolio, setPortfolio] = useState({ totalValue: 0, change24h: 0, changePercent: 0 });
  const [posts, setPosts] = useState<Post[]>([]);
  const [traders, setTraders] = useState<Profile[]>([]);
  const [showBalance, setShowBalance] = useState(true);
  
  const loadData = useCallback(async () => {
    if (!user) return;
    try {
      const wallet = await fetchUserWallet(user.id);
      if (!wallet) { setIsLoading(false); return; }
      const [tokensData, holdingsData, portfolioData, postsData, tradersData] = await Promise.all([
        fetchTokens(), fetchWalletHoldings(wallet.id), fetchPortfolioValue(wallet.id), fetchPosts(), fetchTrendingTraders(),
      ]);
      setTokens(tokensData); setHoldings(holdingsData); setPortfolio(portfolioData); setPosts(postsData.slice(0, 2)); setTraders(tradersData);
    } catch (error) { console.error('Failed to load data:', error); } finally { setIsLoading(false); }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);

  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => t.symbol.toLowerCase() === token.toLowerCase() ? { ...t, price, change24h } : t));
  }, []));

  const handleRefresh = useCallback(async () => { await loadData(); onToast('Portfolio updated!', 'success'); }, [loadData, onToast]);
  const isPositive = portfolio.changePercent >= 0;
  
  const portfolioSparkline = tokens.length > 0 
    ? tokens[0].sparkline.map((_, i) => 
        holdings.reduce((sum, holding) => {
          const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
          return sum + (token ? (token.sparkline[i] || token.price) * holding.total_qty : 0);
        }, 0))
    : [];
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar showLogo showNotifications />
      <PriceTicker />
      <AnnouncementBanner />

      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto pb-24">
        {/* ── Premium Portfolio Card ── */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <PortfolioSkeleton key="skeleton" />
          ) : (
            <motion.div
              key="portfolio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="relative overflow-hidden rounded-2xl border border-border/30"
              style={{
                background: 'linear-gradient(135deg, hsl(var(--card)) 0%, hsl(var(--secondary)) 50%, hsl(var(--card)) 100%)',
              }}
            >
              {/* Decorative gradient orbs */}
              <div className="absolute -top-12 -right-12 w-40 h-40 rounded-full bg-accent/8 blur-3xl" />
              <div className="absolute -bottom-8 -left-8 w-32 h-32 rounded-full bg-primary/6 blur-2xl" />
              
              <div className="relative p-5">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Total Portfolio</p>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1.5 rounded-lg hover:bg-secondary/80 transition-colors"
                  >
                    {showBalance ? <Eye className="w-4 h-4 text-muted-foreground" /> : <EyeOff className="w-4 h-4 text-muted-foreground" />}
                  </button>
                </div>
                
                <motion.h2 
                  className="text-4xl font-extrabold tabular-nums tracking-tight"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  {showBalance 
                    ? `$${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : '••••••'
                  }
                </motion.h2>
                
                <div className="flex items-center gap-2.5 mt-2">
                  <div className={cn(
                    "inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-semibold",
                    isPositive ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                  )}>
                    {isPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                    {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                  </div>
                  <span className="text-muted-foreground text-xs">
                    {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                  </span>
                </div>
                
                <div className="h-16 w-full mt-3 -mb-1">
                  <Sparkline data={portfolioSparkline} width={340} height={64} color={isPositive ? 'hsl(142, 71%, 45%)' : 'hsl(0, 72%, 51%)'} />
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* ── Quick Actions Grid ── */}
        <section>
          <div className="grid grid-cols-4 gap-2.5">
            {quickActions.map((action, i) => (
              <Link key={action.label} to={action.to}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileTap={{ scale: 0.93 }}
                  className="flex flex-col items-center gap-1.5 py-3"
                >
                  <div className={cn(
                    "w-12 h-12 rounded-2xl bg-gradient-to-br flex items-center justify-center",
                    action.gradient
                  )}>
                    <action.icon className={cn("w-5 h-5", action.iconColor)} />
                  </div>
                  <span className="text-[11px] font-medium text-muted-foreground">{action.label}</span>
                </motion.div>
              </Link>
            ))}
          </div>
        </section>

        <LiveActivityTicker />

        {/* ── Market Insights ── */}
        <section className="space-y-3">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Market Insights</h3>
          <div className="grid grid-cols-2 gap-3">
            <FearGreedIndex />
            <MarketOverview />
          </div>
          <PortfolioPerformance sparklineData={portfolioSparkline} totalValue={portfolio.totalValue} changePercent={portfolio.changePercent} />
          <TrendingTokens tokens={tokens} onTokenClick={(token) => onNavigate('wallet', { tokenId: token.id })} />
        </section>
        
        {/* ── Your Assets ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Your Assets</h3>
            <button onClick={() => onNavigate('wallet')} className="text-accent text-xs font-semibold flex items-center gap-0.5">
              View All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          
          <div className="space-y-1.5">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)
            ) : holdings.length === 0 ? (
              <EmptyState type="wallet" title="No Assets Yet" description="Deposit crypto to start building your portfolio">
                <Link to="/app/deposit">
                  <motion.button whileTap={{ scale: 0.95 }} className="px-6 py-2.5 bg-accent text-accent-foreground rounded-xl text-sm font-semibold">
                    Add Funds
                  </motion.button>
                </Link>
              </EmptyState>
            ) : (
              holdings.slice(0, 4).map((holding, index) => {
                const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
                if (!token) return null;
                const value = holding.total_qty * token.price;
                const isTokenPositive = token.change24h >= 0;
                return (
                  <motion.button
                    key={holding.token}
                    initial={{ opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.04 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('wallet', { tokenId: token.id })}
                    className="w-full flex items-center gap-3 p-3 bg-card rounded-xl border border-border/30 hover:border-border/60 transition-colors"
                  >
                    <CryptoIcon symbol={token.symbol} size="md" />
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-semibold text-sm">{token.name}</p>
                      <p className="text-xs text-muted-foreground">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm tabular-nums">${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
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
        
        {/* ── Top Traders ── */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground">Top Traders</h3>
            <button onClick={() => onNavigate('feed')} className="text-accent text-xs font-semibold flex items-center gap-0.5">
              See All <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[80px] h-[100px] shimmer rounded-2xl" />)
            ) : traders.slice(0, 5).map((trader, index) => (
              <motion.div
                key={trader.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.04 }}
                className="flex-shrink-0 w-[80px] bg-card rounded-2xl p-2.5 border border-border/30 text-center"
              >
                <UserAvatar initials={trader.display_name?.substring(0, 2).toUpperCase() || 'U'} size="md" className="mx-auto" />
                <p className="font-medium text-[10px] mt-1.5 truncate">{trader.display_name || 'User'}</p>
                <p className="text-success text-[9px] font-semibold">Active</p>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
    </PullToRefresh>
  );
}
