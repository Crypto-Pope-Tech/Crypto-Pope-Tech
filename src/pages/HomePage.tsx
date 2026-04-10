import { useState, useEffect, useCallback } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, BarChart3, Eye, EyeOff, Gift, Users, RefreshCw, Bot, ArrowDownUp, UserPlus, Send, Repeat } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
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
  initial: { opacity: 0, y: 12 },
  animate: { opacity: 1, y: 0 },
  transition: { duration: 0.3 },
};

const stagger = {
  animate: { transition: { staggerChildren: 0.04 } },
};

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
  
  const portfolioSparkline = tokens.length > 0 
    ? tokens[0].sparkline.map((_, i) => 
        holdings.reduce((sum, holding) => {
          const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
          if (!token) return sum;
          return sum + (token.sparkline[i] || token.price) * holding.total_qty;
        }, 0)
      )
    : [];

  const quickActions = [
    { icon: ArrowUpFromLine, label: 'Deposit', to: '/app/deposit', color: 'text-primary' },
    { icon: ArrowDownToLine, label: 'Withdraw', to: '/app/withdraw', color: 'text-success' },
    { icon: Send, label: 'Send', to: '/app/transfer', color: 'text-foreground' },
    { icon: Repeat, label: 'Swap', to: '/app/swap', color: 'text-foreground' },
  ];

  const services = [
    { icon: BarChart3, label: 'Trade', action: () => onNavigate('trade') },
    { icon: Gift, label: 'Earn 25%', to: '/app/earn' },
    { icon: Users, label: 'Copy Trade', to: '/app/copy-trading' },
    { icon: Bot, label: 'AI Chat', to: '/app/assistant' },
    { icon: Bot, label: 'Trade Bot', to: '/app/trading-bot' },
    { icon: UserPlus, label: 'Refer', to: '/app/referrals' },
  ];
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar showLogo showNotifications />
      <AnnouncementBanner />

      <div className="px-4 pt-4 pb-20 space-y-6 max-w-lg mx-auto">
        {/* Portfolio Hero */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <div key="skeleton" className="space-y-3">
              <div className="h-4 w-24 shimmer" />
              <div className="h-10 w-48 shimmer" />
              <div className="h-4 w-32 shimmer" />
              <div className="h-16 w-full shimmer" />
            </div>
          ) : (
            <motion.div key="content" {...fadeUp}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-muted-foreground uppercase tracking-widest font-medium">Total Balance</span>
                <button
                  onClick={() => setShowBalance(!showBalance)}
                  className="p-1 rounded-md hover:bg-secondary/60 transition-colors"
                >
                  {showBalance ? <Eye className="w-3.5 h-3.5 text-muted-foreground" /> : <EyeOff className="w-3.5 h-3.5 text-muted-foreground" />}
                </button>
              </div>
              
              <h2 className="text-4xl font-semibold tabular-nums tracking-tight mb-1">
                {showBalance 
                  ? `$${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                  : '••••••'
                }
              </h2>
              
              <div className="flex items-center gap-2 mb-4">
                <span className={cn(
                  "text-sm font-medium tabular-nums",
                  isPositive ? "text-success" : "text-destructive"
                )}>
                  {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                </span>
                <span className="text-xs text-muted-foreground">
                  {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                </span>
              </div>
              
              <div className="h-14 w-full">
                <Sparkline 
                  data={portfolioSparkline} 
                  width={350} 
                  height={56} 
                  color={isPositive ? 'hsl(158, 100%, 49%)' : 'hsl(340, 82%, 52%)'}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Quick Actions */}
        <motion.div className="grid grid-cols-4 gap-3" variants={stagger} initial="initial" animate="animate">
          {quickActions.map((action) => (
            <Link key={action.label} to={action.to}>
              <motion.div
                variants={fadeUp}
                whileTap={{ scale: 0.95 }}
                className="flex flex-col items-center gap-2 py-3"
              >
                <div className="w-11 h-11 rounded-full bg-secondary/80 border border-border/50 flex items-center justify-center">
                  <action.icon className={cn("w-[18px] h-[18px]", action.color)} strokeWidth={1.5} />
                </div>
                <span className="text-[11px] text-muted-foreground font-medium">{action.label}</span>
              </motion.div>
            </Link>
          ))}
        </motion.div>

        {/* Services Grid */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">Services</h3>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {services.map((svc) => {
              const content = (
                <motion.div
                  whileTap={{ scale: 0.96 }}
                  className="flex flex-col items-center gap-1.5 py-3 px-2 rounded-lg border border-border/50 bg-card/50 hover:bg-card transition-colors"
                >
                  <svc.icon className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
                  <span className="text-[11px] font-medium text-foreground">{svc.label}</span>
                </motion.div>
              );
              if (svc.to) return <Link key={svc.label} to={svc.to}>{content}</Link>;
              return <button key={svc.label} onClick={svc.action} className="text-left">{content}</button>;
            })}
          </div>
        </section>

        {/* Live Ticker */}
        <LiveActivityTicker />
        
        {/* Assets */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium">Your Assets</h3>
            <button onClick={() => onNavigate('wallet')} className="text-primary text-xs font-medium flex items-center gap-0.5">
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          
          <div className="space-y-1">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 shimmer" />)
            ) : holdings.length === 0 ? (
              <div className="text-center py-10">
                <div className="w-12 h-12 mx-auto mb-3 rounded-full bg-secondary flex items-center justify-center">
                  <ArrowDownUp className="w-5 h-5 text-muted-foreground" />
                </div>
                <p className="text-sm text-muted-foreground mb-1">No assets yet</p>
                <Link to="/app/deposit" className="text-primary text-sm font-medium">Make a deposit</Link>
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
                    transition={{ delay: index * 0.03 }}
                    whileTap={{ scale: 0.99 }}
                    onClick={() => onNavigate('wallet', { tokenId: token.id })}
                    className="w-full flex items-center gap-3 py-3 px-1 border-b border-border/30 last:border-0"
                  >
                    <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                    
                    <div className="flex-1 text-left min-w-0">
                      <p className="text-sm font-medium">{token.name}</p>
                      <p className="text-xs text-muted-foreground tabular-nums">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>

                    <div className="w-14 h-8 mr-2">
                      <Sparkline data={token.sparkline} width={56} height={32} color={isTokenPositive ? 'hsl(158,100%,49%)' : 'hsl(340,82%,52%)'} />
                    </div>
                    
                    <div className="text-right">
                      <p className="text-sm font-medium tabular-nums">
                        ${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                      <p className={cn("text-xs tabular-nums", isTokenPositive ? "text-success" : "text-destructive")}>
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
              <h3 className="text-sm font-medium">Top Traders</h3>
              <button onClick={() => onNavigate('feed')} className="text-primary text-xs font-medium flex items-center gap-0.5">
                See All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide -mx-4 px-4 pb-1">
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
