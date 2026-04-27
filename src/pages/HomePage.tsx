import { useState, useEffect, useCallback } from 'react';
import { LiveActivityTicker } from '@/components/LiveActivityTicker';
import { AnnouncementBanner } from '@/components/AnnouncementBanner';
import { EmptyState } from '@/components/EmptyState';
import { CryptoIcon } from '@/components/CryptoIcon';
import { motion, AnimatePresence } from 'framer-motion';
import { TrendingUp, TrendingDown, ArrowRight, ArrowDownToLine, ArrowUpFromLine, Eye, EyeOff, Gift, Users, RefreshCw, Bot, ArrowDownUp, UserPlus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { UserAvatar } from '@/components/UserAvatar';
import { PortfolioSkeleton } from '@/components/VaultSkeleton';
import { PullToRefresh } from '@/components/PullToRefresh';
import { PriceTicker } from '@/components/PriceTicker';
import { FearGreedIndex, TrendingTokens, PortfolioPerformance, MarketOverview } from '@/components/widgets';
import { PriceChart } from '@/components/PriceChart';
import { TokenDetailsModal } from '@/components/TokenDetailsModal';
import { useWatchlist } from '@/hooks/useWatchlist';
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
  { label: 'Deposit', icon: ArrowUpFromLine, to: '/app/deposit' },
  { label: 'Withdraw', icon: ArrowDownToLine, to: '/app/withdraw' },
  { label: 'Swap', icon: ArrowDownUp, to: '/app/swap' },
  { label: 'Transfer', icon: RefreshCw, to: '/app/transfer' },
  { label: 'Earn', icon: Gift, to: '/app/earn' },
  { label: 'Copy Trade', icon: Users, to: '/app/copy-trading' },
  { label: 'AI Chat', icon: Bot, to: '/app/assistant' },
  { label: 'Refer', icon: UserPlus, to: '/app/referrals' },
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
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const { watchlist, isFavorite, toggleFavorite } = useWatchlist();
  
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
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background bg-atmosphere bg-grid">
      <TopBar showLogo showNotifications />
      <PriceTicker />
      <AnnouncementBanner />

      <div className="px-4 py-4 space-y-7 max-w-lg mx-auto pb-8">
        {/* ── Portfolio Card — monochrome hero ── */}
        <AnimatePresence mode="wait">
          {isLoading ? (
            <PortfolioSkeleton key="skeleton" />
          ) : (
            <motion.div
              key="portfolio"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="premium-panel balance-gradient relative overflow-hidden rounded-[28px]"
            >
              {/* Subtle inner gradient sheen */}
              <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(120deg,hsl(var(--foreground)/0.08),transparent_38%,hsl(var(--background)/0.28))]" />
              <div className="pointer-events-none absolute -right-16 -top-16 h-48 w-48 rounded-full bg-foreground/10 blur-3xl" />

              <div className="relative p-6">
                <div className="flex items-center justify-between mb-3">
                  <p className="section-label">Total Portfolio</p>
                  <button
                    onClick={() => setShowBalance(!showBalance)}
                    className="p-1.5 rounded-lg hover:bg-white/5 transition-colors"
                    aria-label="Toggle balance visibility"
                  >
                    {showBalance ? <Eye className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} /> : <EyeOff className="w-4 h-4 text-muted-foreground" strokeWidth={1.5} />}
                  </button>
                </div>

                <motion.h2
                  className="font-display text-[44px] font-semibold leading-none tabular-nums text-foreground sm:text-5xl"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.1 }}
                >
                  {showBalance
                    ? `$${portfolio.totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    : '••••••'}
                </motion.h2>

                <div className="flex items-center gap-2.5 mt-3">
                  <span className={cn(
                    "chip",
                    portfolio.changePercent === 0 ? "chip-neutral" : isPositive ? "chip-success" : "chip-loss"
                  )}>
                    {portfolio.changePercent !== 0 && (isPositive ? <TrendingUp className="w-3 h-3" strokeWidth={2} /> : <TrendingDown className="w-3 h-3" strokeWidth={2} />)}
                    {isPositive ? '+' : ''}{portfolio.changePercent.toFixed(2)}%
                  </span>
                  <span className="text-muted-foreground text-xs font-mono">
                    {isPositive ? '+' : ''}${Math.abs(portfolio.change24h).toFixed(2)} today
                  </span>
                </div>

                <div className="mt-5 grid grid-cols-2 gap-3">
                  <div className="rounded-2xl border border-border/45 bg-background/35 p-3">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Assets</p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{holdings.length}</p>
                  </div>
                  <div className="rounded-2xl border border-border/45 bg-background/35 p-3">
                    <p className="text-[10px] font-semibold uppercase text-muted-foreground">Watchlist</p>
                    <p className="mt-1 font-display text-xl font-semibold tabular-nums text-foreground">{watchlist.length}</p>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── Quick Actions — uniform monochrome tiles ── */}
        <section>
          <div className="grid grid-cols-4 gap-2">
            {quickActions.map((action, i) => (
              <Link key={action.label} to={action.to}>
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.03 }}
                  whileTap={{ scale: 0.94 }}
                  className="premium-panel flex min-h-[88px] flex-col items-center justify-center gap-2 rounded-2xl px-1.5 py-4 transition-all hover:-translate-y-0.5 hover:shadow-elevated"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-border/50 bg-background/35 shadow-inner">
                    <action.icon className="h-5 w-5 text-foreground/85" strokeWidth={1.7} />
                  </div>
                  <span className="text-[11px] font-semibold text-muted-foreground leading-tight text-center">{action.label}</span>
                </motion.div>
              </Link>
            ))}
          </div>
        </section>

        <LiveActivityTicker />

        {/* ── Watchlist ── */}
        {!isLoading && tokens.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="section-label">Watchlist</h3>
              <span className="beta-badge">Live</span>
            </div>
            <div className="flex gap-3 overflow-x-auto scrollbar-hide pb-1 -mx-4 px-4">
              {tokens.filter((t) => watchlist.includes(t.symbol.toUpperCase())).slice(0, 6).map((token) => (
                <button key={token.id} onClick={() => setSelectedToken(token)} className="premium-panel min-w-[150px] rounded-2xl p-3 text-left">
                  <div className="flex items-center justify-between"><CryptoIcon symbol={token.symbol} size="sm" /><span className={cn("font-mono text-xs", token.change24h >= 0 ? "text-success" : "text-destructive")}>{token.change24h >= 0 ? '+' : ''}{token.change24h.toFixed(1)}%</span></div>
                  <p className="mt-3 font-display font-semibold">{token.symbol}</p>
                  <p className="font-mono text-xs text-muted-foreground">${token.price.toLocaleString(undefined, { maximumFractionDigits: token.price < 1 ? 6 : 2 })}</p>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* ── Featured Chart ── */}
        {!isLoading && tokens.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="section-label">Featured Market</h3>
              <button onClick={() => onNavigate('trade')} className="text-foreground text-xs font-semibold flex items-center gap-1 hover:opacity-70 transition-opacity">
                View All <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
              </button>
            </div>
            <PriceChart
              symbol={tokens[0].symbol}
              name={tokens[0].name}
              price={tokens[0].price}
              change24h={tokens[0].change24h}
              data={tokens[0].sparkline}
            />
          </section>
        )}

        {/* ── Market Insights ── */}
        <section className="space-y-3">
          <h3 className="section-label">Market Insights</h3>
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
            <h3 className="section-label">Your Assets</h3>
            <button onClick={() => onNavigate('wallet')} className="text-foreground text-xs font-semibold flex items-center gap-1 hover:opacity-70 transition-opacity">
              View All <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>

          <div className="space-y-1.5">
            {isLoading ? (
              Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-16 shimmer rounded-xl" />)
            ) : holdings.length === 0 ? (
              <EmptyState type="wallet" title="No Assets Yet" description="Deposit crypto to start building your portfolio">
                <Link to="/app/deposit">
                  <motion.button whileTap={{ scale: 0.95 }} className="px-6 py-3 bg-foreground text-background rounded-full text-sm font-semibold">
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
                    onClick={() => setSelectedToken(token)}
                    className="premium-panel w-full flex items-center gap-3 rounded-2xl p-3 transition-all hover:-translate-y-0.5"
                  >
                    <CryptoIcon symbol={token.symbol} size="md" />
                    <div className="flex-1 text-left min-w-0">
                      <p className="font-semibold text-sm text-foreground">{token.name}</p>
                      <p className="text-xs text-muted-foreground font-mono">{holding.total_qty.toFixed(4)} {token.symbol}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-sm tabular-nums text-foreground">${value.toLocaleString(undefined, { maximumFractionDigits: 2 })}</p>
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
            <h3 className="section-label">Top Traders</h3>
            <button onClick={() => onNavigate('feed')} className="text-foreground text-xs font-semibold flex items-center gap-1 hover:opacity-70 transition-opacity">
              See All <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
          <div className="flex gap-2.5 overflow-x-auto scrollbar-hide pb-2 -mx-4 px-4">
            {isLoading ? (
              Array.from({ length: 4 }).map((_, i) => <div key={i} className="flex-shrink-0 w-[84px] h-[110px] shimmer rounded-2xl" />)
            ) : traders.slice(0, 5).map((trader, index) => (
              <motion.div
                key={trader.id}
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: index * 0.04 }}
                className="flex-shrink-0 w-[84px] bg-surface-token rounded-2xl p-3 border-hairline text-center"
              >
                <UserAvatar initials={trader.display_name?.substring(0, 2).toUpperCase() || 'U'} size="md" className="mx-auto" />
                <p className="font-medium text-[11px] mt-2 truncate text-foreground">{trader.display_name || 'User'}</p>
                <span className="chip chip-success mt-1.5 mx-auto" style={{ height: '18px', fontSize: '8.5px', padding: '0 6px' }}>Active</span>
              </motion.div>
            ))}
          </div>
        </section>
      </div>
      <TokenDetailsModal token={selectedToken} isFavorite={selectedToken ? isFavorite(selectedToken.symbol) : false} onToggleFavorite={toggleFavorite} onClose={() => setSelectedToken(null)} />
    </PullToRefresh>
  );
}
