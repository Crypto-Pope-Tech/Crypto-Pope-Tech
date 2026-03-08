import { useState, useEffect, useCallback } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, BarChart3, Eye, EyeOff, Gift, Users, RefreshCw, Bot, HelpCircle, Settings, Bell, Shield, ArrowDownUp, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { Sparkline } from '@/components/Sparkline';
import { TokenIcon } from '@/components/ui/TokenIcon';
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
      if (!wallet) {
        setIsLoading(false);
        return;
      }
      
      const [tokensData, holdingsData, portfolioData, postsData, tradersData] = await Promise.all([
        fetchTokens(),
        fetchWalletHoldings(wallet.id),
        fetchPortfolioValue(wallet.id),
        fetchPosts(),
        fetchTrendingTraders(),
      ]);
      
      setTokens(tokensData);
      setHoldings(holdingsData);
      setPortfolio(portfolioData);
      setPosts(postsData.slice(0, 2));
      setTraders(tradersData);
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Subscribe to real-time price updates
  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => 
      t.symbol.toLowerCase() === token.toLowerCase() 
        ? { ...t, price, change24h } 
        : t
    ));
  }, []));

  const handleRefresh = useCallback(async () => {
    await loadData();
    onToast('Portfolio updated!', 'success');
  }, [loadData, onToast]);
  
  const isPositive = portfolio.changePercent >= 0;
  
  // Calculate portfolio sparkline from tokens
  const portfolioSparkline = tokens.length > 0 
    ? tokens[0].sparkline.map((_, i) => 
        holdings.reduce((sum, holding) => {
          const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
          if (!token) return sum;
          return sum + (token.sparkline[i] || token.price) * holding.total_qty;
        }, 0)
      )
    : [];
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar showLogo showNotifications />
      
      {/* Real-time Price Ticker */}
      <PriceTicker />

      {/* Announcements */}
      <AnnouncementBanner />

      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto pb-24">
        {/* Portfolio Balance Card */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <PortfolioSkeleton key="skeleton" />
          ) : (
            <motion.div
              key="content"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-card rounded-2xl p-5 border border-border/50"
            >
              <div className="flex items-center justify-between mb-3">
                <p className="text-muted-foreground text-sm font-medium">Total Balance</p>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-1.5 rounded-lg hover:bg-secondary transition-colors"
                  aria-label={showBalance ? 'Hide balance' : 'Show balance'}
                >
                  {showBalance ? (
                    <Eye className="w-4 h-4 text-muted-foreground" />
                  ) : (
                    <EyeOff className="w-4 h-4 text-muted-foreground" />
                  )}
                </button>
              </div>
              
              <motion.h2 
                className="text-3xl font-bold tabular-nums mb-2"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
              >
                {showBalance 
                  ? `$${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '••••••'
                }
              </motion.h2>
              
              <div className="flex items-center gap-3 mb-4">
                <div className={cn(
                  "flex items-center gap-1 px-2 py-1 rounded-lg text-sm font-medium",
                  isPositive ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                )}>
                  {isPositive ? <TrendingUp className="w-3.5 h-3.5" /> : <TrendingDown className="w-3.5 h-3.5" />}
                  {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                </div>
                <span className="text-muted-foreground text-sm">
                  {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                </span>
              </div>
              
              {/* Sparkline */}
              <div className="h-14 w-full">
                <Sparkline 
                  data={portfolioSparkline} 
                  width={300} 
                  height={56} 
                  color={isPositive ? 'hsl(142, 71%, 45%)' : 'hsl(0, 72%, 51%)'}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        
        {/* Quick Actions - 2 rows */}
        <section className="space-y-2">
          <div className="grid grid-cols-4 gap-2">
            <Link to="/app/deposit">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <ArrowUpFromLine className="w-5 h-5 text-accent" />
                </div>
                <span className="text-xs font-medium">Deposit</span>
              </motion.div>
            </Link>
            
            <Link to="/app/withdraw">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                  <ArrowDownToLine className="w-5 h-5 text-success" />
                </div>
                <span className="text-xs font-medium">Withdraw</span>
              </motion.div>
            </Link>
            
            <motion.button
              whileTap={{ scale: 0.95 }}
              onClick={() => onNavigate('trade')}
              className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
            >
              <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                <BarChart3 className="w-5 h-5 text-foreground" />
              </div>
              <span className="text-xs font-medium">Trade</span>
            </motion.button>
            
            <Link to="/app/transfer">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <RefreshCw className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs font-medium">Transfer</span>
              </motion.div>
            </Link>
          </div>
          
          <div className="grid grid-cols-4 gap-2">
            <Link to="/app/earn">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Gift className="w-5 h-5 text-accent" />
                </div>
                <span className="text-xs font-medium">Earn 25%</span>
              </motion.div>
            </Link>
            
            <Link to="/app/copy-trading">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-warning/10 flex items-center justify-center">
                  <Users className="w-5 h-5 text-warning" />
                </div>
                <span className="text-xs font-medium">Copy Trade</span>
              </motion.div>
            </Link>
            
            <Link to="/app/assistant">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                  <Bot className="w-5 h-5 text-foreground" />
                </div>
                <span className="text-xs font-medium">AI Chat</span>
              </motion.div>
            </Link>
            
            <Link to="/app/trading-bot">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs font-medium">Trade Bot</span>
              </motion.div>
            </Link>
          </div>

          <div className="grid grid-cols-4 gap-2">
            <Link to="/app/support">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-muted flex items-center justify-center">
                  <HelpCircle className="w-5 h-5 text-muted-foreground" />
                </div>
                <span className="text-xs font-medium">Support</span>
              </motion.div>
            </Link>

            <Link to="/app/settings">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
                  <Settings className="w-5 h-5 text-foreground" />
                </div>
                <span className="text-xs font-medium">Settings</span>
              </motion.div>
            </Link>

            <Link to="/app/transactions">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <BarChart3 className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs font-medium">History</span>
              </motion.div>
            </Link>

            <Link to="/app/notifications">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-accent" />
                </div>
                <span className="text-xs font-medium">Inbox</span>
              </motion.div>
            </Link>
          </div>

          {/* Row 4: Swap + Referrals */}
          <div className="grid grid-cols-4 gap-2">
            <Link to="/app/swap">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                  <ArrowDownUp className="w-5 h-5 text-primary" />
                </div>
                <span className="text-xs font-medium">Swap</span>
              </motion.div>
            </Link>
            <Link to="/app/referrals">
              <motion.div
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-1.5 p-3 rounded-xl bg-card border border-border/50"
              >
                <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center">
                  <UserPlus className="w-5 h-5 text-success" />
                </div>
                <span className="text-xs font-medium">Refer</span>
              </motion.div>
            </Link>
          </div>
        </section>

        {/* Live Activity */}
        <LiveActivityTicker />

        {/* Dashboard Widgets Section */}
        <section className="space-y-3">
          <h3 className="font-semibold text-base">Market Insights</h3>
          
          <div className="grid grid-cols-1 gap-3">
            {/* Fear & Greed + Market Overview in a row */}
            <div className="grid grid-cols-2 gap-3">
              <FearGreedIndex />
              <MarketOverview />
            </div>
            
            {/* Portfolio Performance Chart */}
            <PortfolioPerformance 
              sparklineData={portfolioSparkline}
              totalValue={portfolio.totalValue}
              changePercent={portfolio.changePercent}
            />
            
            {/* Trending Tokens */}
            <TrendingTokens 
              tokens={tokens}
              onTokenClick={(token) => onNavigate('wallet', { tokenId: token.id })}
            />
          </div>
        </section>
        
        {/* Your Assets */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-base">Your Assets</h3>
            <button 
              onClick={() => onNavigate('wallet')}
              className="text-accent text-sm font-medium flex items-center gap-1"
            >
              View All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          
          <div className="space-y-2">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => (
                <div key={i} className="h-16 shimmer rounded-xl" />
              ))
            ) : holdings.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No assets yet. Start trading!</p>
              </div>
            ) : (
              holdings.slice(0, 3).map((holding, index) => {
                const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
                if (!token) return null;
                const value = holding.total_qty * token.price;
                const isTokenPositive = token.change24h >= 0;
                
                return (
                  <motion.button
                    key={holding.token}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.05 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('wallet', { tokenId: token.id })}
                    className="w-full flex items-center gap-3 p-3 bg-card rounded-xl border border-border/50"
                  >
                    <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                    
                    <div className="flex-1 text-left">
                      <p className="font-semibold">{token.name}</p>
                      <p className="text-sm text-muted-foreground">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>
                    
                    <div className="text-right">
                      <p className="font-semibold tabular-nums">
                        ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                      <p className={cn(
                        "text-sm tabular-nums",
                        isTokenPositive ? "text-success" : "text-destructive"
                      )}>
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
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-base">Top Traders</h3>
            <button 
              onClick={() => onNavigate('feed')}
              className="text-accent text-sm font-medium flex items-center gap-1"
            >
              See All <ArrowRight className="w-4 h-4" />
            </button>
          </div>
          
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex-shrink-0 w-24 h-28 shimmer rounded-xl" />
              ))
            ) : traders.length === 0 ? (
              <div className="text-center py-4 text-muted-foreground text-sm w-full">
                No traders yet
              </div>
            ) : (
              traders.slice(0, 5).map((trader, index) => (
                <motion.div
                  key={trader.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: index * 0.05 }}
                  className="flex-shrink-0 w-24 bg-card rounded-xl p-3 border border-border/50 text-center"
                >
                  <UserAvatar 
                    initials={trader.display_name?.substring(0, 2).toUpperCase() || trader.username?.substring(0, 2).toUpperCase() || 'U'} 
                    size="md" 
                    className="mx-auto" 
                  />
                  <p className="font-medium text-xs mt-2 truncate">{trader.display_name || trader.username || 'User'}</p>
                  <p className="text-success text-xs font-semibold mt-0.5">
                    Active
                  </p>
                </motion.div>
              ))
            )}
          </div>
        </section>
        
        {/* Recent Activity */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-base">Recent Activity</h3>
            <Link to="/app/transactions" className="text-accent text-sm font-medium flex items-center gap-1">
              View All <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          
          <div className="space-y-2">
            {isLoading ? (
              <PostSkeleton />
            ) : posts.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p className="text-sm">No recent posts</p>
              </div>
            ) : (
              posts.map((post, index) => (
                <motion.div
                  key={post.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                  className="bg-card rounded-xl p-4 border border-border/50"
                >
                  <div className="flex items-center gap-3 mb-2">
                    <UserAvatar 
                      initials={post.profile?.display_name?.substring(0, 2).toUpperCase() || 'U'} 
                      size="sm" 
                    />
                    <div className="flex-1">
                      <p className="font-medium text-sm">{post.profile?.display_name || post.profile?.username || 'User'}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(post.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground line-clamp-2">{post.content}</p>
                </motion.div>
              ))
            )}
          </div>
        </section>
      </div>
    </PullToRefresh>
  );
}
