import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { ChevronDown, ChevronUp, X, QrCode, Send, ArrowDownToLine, ArrowUpFromLine, Clock, TrendingUp, TrendingDown, Copy } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { TokenRow } from '@/components/TokenRow';
import { CryptoIcon } from '@/components/CryptoIcon';
import { EmptyState } from '@/components/EmptyState';
import { TokenRowSkeleton } from '@/components/VaultSkeleton';
import { Sparkline } from '@/components/Sparkline';
import { Button } from '@/components/ui/button';
import { TokenDetailsModal } from '@/components/TokenDetailsModal';
import { useWatchlist } from '@/hooks/useWatchlist';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import { 
  fetchTokens, fetchUserWallet, fetchWalletHoldings, fetchPositions, fetchTransactions,
  type Token, type WalletHolding, type Position, type Transaction,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

interface WalletPageProps {
  initialTokenId?: string;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function WalletPage({ initialTokenId, onToast }: WalletPageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [positions, setPositions] = useState<Position[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [selectedHolding, setSelectedHolding] = useState<WalletHolding | null>(null);
  const [showLotsBreakdown, setShowLotsBreakdown] = useState(false);
  const [showQRModal, setShowQRModal] = useState(false);
  const [walletAddress, setWalletAddress] = useState('');
  const { isFavorite, toggleFavorite } = useWatchlist();
  
  useEffect(() => {
    const loadData = async () => {
      if (!user) return;
      try {
        const wallet = await fetchUserWallet(user.id);
        if (!wallet) { setIsLoading(false); return; }
        if (wallet.wallet_address) setWalletAddress(wallet.wallet_address);
        const [tokensData, holdingsData, positionsData, txData] = await Promise.all([
          fetchTokens(), fetchWalletHoldings(wallet.id), fetchPositions(wallet.id), fetchTransactions(wallet.id),
        ]);
        setTokens(tokensData); setHoldings(holdingsData); setPositions(positionsData); setTransactions(txData);
        if (initialTokenId) {
          const token = tokensData.find(t => t.id === initialTokenId);
          const holding = holdingsData.find(h => h.token.toLowerCase() === token?.symbol.toLowerCase());
          if (token) { setSelectedToken(token); setSelectedHolding(holding || null); }
        }
      } catch (error) { console.error('Failed to load data:', error); } finally { setIsLoading(false); }
    };
    loadData();
  }, [user, initialTokenId]);

  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => t.symbol.toLowerCase() === token.toLowerCase() ? { ...t, price, change24h } : t));
    setSelectedToken(prev => prev && prev.symbol.toLowerCase() === token.toLowerCase() ? { ...prev, price, change24h } : prev);
  }, []));
  
  const handleTokenClick = (token: Token, holding?: WalletHolding) => { setSelectedToken(token); setSelectedHolding(holding || null); setShowLotsBreakdown(false); };
  const handleClose = () => { setSelectedToken(null); setSelectedHolding(null); setShowLotsBreakdown(false); };
  const filteredTransactions = selectedToken ? transactions.filter(tx => tx.token.toLowerCase() === selectedToken.symbol.toLowerCase()) : [];
  const tokenPositions = selectedToken ? positions.filter(p => p.token.toLowerCase() === selectedToken.symbol.toLowerCase()) : [];
  const totalValue = holdings.reduce((sum, h) => { const t = tokens.find(tk => tk.symbol.toLowerCase() === h.token.toLowerCase()); return sum + (t ? h.total_qty * t.price : 0); }, 0);
  
  return (
    <div className="min-h-screen bg-background">
      <TopBar title="Wallet" />
      
      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto pb-28">
        {/* Portfolio Summary */}
        {!isLoading && holdings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="premium-panel balance-gradient relative overflow-hidden rounded-[28px]"
          >
            <div className="absolute -top-10 -right-10 w-32 h-32 rounded-full bg-accent/8 blur-3xl" />
            <div className="relative p-5">
              <p className="text-muted-foreground text-xs font-medium uppercase tracking-wider">Total Balance</p>
              <p className="text-4xl font-extrabold tabular-nums tracking-tight mt-1">
                ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              </p>
              <p className="text-xs text-muted-foreground mt-1.5">
                {holdings.length} asset{holdings.length !== 1 ? 's' : ''} • {walletAddress ? `${walletAddress.slice(0, 6)}...${walletAddress.slice(-4)}` : ''}
              </p>
              
              {/* Quick action row */}
              <div className="flex gap-2 mt-4">
                <Link to="/app/deposit" className="flex-1">
                  <Button size="sm" className="w-full rounded-xl bg-accent/15 text-accent hover:bg-accent/25 border-0 h-9 text-xs font-semibold">
                    <ArrowUpFromLine className="w-3.5 h-3.5 mr-1.5" />Deposit
                  </Button>
                </Link>
                <Link to="/app/withdraw" className="flex-1">
                  <Button size="sm" variant="outline" className="w-full rounded-xl h-9 text-xs font-semibold border-border/40">
                    <ArrowDownToLine className="w-3.5 h-3.5 mr-1.5" />Withdraw
                  </Button>
                </Link>
                <Button size="sm" variant="outline" className="rounded-xl h-9 text-xs font-semibold border-border/40 px-3" onClick={() => {
                  navigator.clipboard.writeText(walletAddress);
                  onToast('Address copied!', 'success');
                }}>
                  <Copy className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          </motion.div>
        )}
        
        {/* Holdings */}
        <div className="space-y-1.5">
          <h3 className="font-semibold text-sm uppercase tracking-wider text-muted-foreground mb-3">Holdings</h3>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <TokenRowSkeleton key={i} />)
          ) : holdings.length === 0 ? (
            <EmptyState type="wallet" title="No Assets Yet" description="Buy your first crypto to start building your portfolio">
              <div className="flex gap-3">
                <Link to="/app/deposit">
                  <Button className="rounded-xl bg-accent hover:bg-accent/90 text-accent-foreground px-6 h-11 font-semibold">
                    <ArrowDownToLine className="w-4 h-4 mr-2" />Add Funds
                  </Button>
                </Link>
              </div>
            </EmptyState>
          ) : (
            holdings.map((holding, index) => {
              const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
              if (!token) return null;
              return (
                <motion.div key={holding.token} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.04 }}>
                  <TokenRow token={token} balance={holding.total_qty} daysHeld={holding.days_held} onClick={() => handleTokenClick(token, holding)} />
                </motion.div>
              );
            })
          )}
        </div>
      </div>
      
      {/* Legacy token detail sheet replaced by premium token detail modal */}
      <div className="hidden">
      <AnimatePresence>
        {false && selectedToken && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-background/70 backdrop-blur-xl z-50" onClick={handleClose} />
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 top-16 z-50 bg-background rounded-t-3xl overflow-y-auto"
            >
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1"><div className="w-10 h-1 rounded-full bg-border" /></div>
              
              <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 px-4 py-3 border-b border-border/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <CryptoIcon symbol={selectedToken.symbol} size="lg" />
                    <div>
                      <h2 className="text-xl font-bold">{selectedToken.name}</h2>
                      <p className="text-muted-foreground text-sm">{selectedToken.symbol}</p>
                    </div>
                  </div>
                  <button onClick={handleClose} className="p-2 rounded-xl hover:bg-secondary transition-colors"><X className="w-5 h-5" /></button>
                </div>
              </div>
              
              <div className="p-4 space-y-5 pb-safe">
                {selectedHolding && (
                  <div className="text-center py-3">
                    <p className="text-muted-foreground text-xs uppercase tracking-wider mb-1">Your Balance</p>
                    <p className="text-4xl font-extrabold tabular-nums">${(selectedHolding.total_qty * selectedToken.price).toLocaleString(undefined, { minimumFractionDigits: 2 })}</p>
                    <p className="text-muted-foreground text-sm mt-1">{selectedHolding.total_qty.toLocaleString(undefined, { maximumFractionDigits: 6 })} {selectedToken.symbol}</p>
                    <div className="flex items-center justify-center gap-2 mt-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-accent/10 text-accent text-xs font-medium">
                        <Clock className="w-3 h-3" />{selectedHolding.days_held} days held
                      </span>
                    </div>
                  </div>
                )}
                
                {/* Price Chart */}
                <div className="premium-panel rounded-2xl p-4">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-2xl font-bold tabular-nums">${selectedToken.price.toLocaleString()}</span>
                    <div className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold",
                      selectedToken.change24h >= 0 ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive"
                    )}>
                      {selectedToken.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {selectedToken.change24h >= 0 ? '+' : ''}{selectedToken.change24h.toFixed(2)}%
                    </div>
                  </div>
                  <Sparkline data={selectedToken.sparkline} width={320} height={80} color={selectedToken.change24h >= 0 ? 'hsl(142, 71%, 45%)' : 'hsl(0, 72%, 51%)'} />
                  <p className="text-[10px] text-muted-foreground text-center mt-2 uppercase tracking-wider">7 Day Price</p>
                </div>
                
                {/* Positions */}
                {tokenPositions.length > 1 && (
                  <div className="bg-card rounded-2xl border border-border/30 overflow-hidden">
                    <button onClick={() => setShowLotsBreakdown(!showLotsBreakdown)} className="w-full flex items-center justify-between p-4">
                      <span className="font-medium text-sm">Position Breakdown</span>
                      {showLotsBreakdown ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </button>
                    <AnimatePresence>
                      {showLotsBreakdown && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="px-4 pb-4 space-y-2">
                            {tokenPositions.map((position) => (
                              <div key={position.id} className="flex items-center justify-between p-2.5 bg-secondary/30 rounded-xl text-sm">
                                <div>
                                  <p className="font-medium">{position.qty.toFixed(6)} {selectedToken.symbol}</p>
                                  <p className="text-xs text-muted-foreground">{new Date(position.acquired_at).toLocaleDateString()}</p>
                                </div>
                                {position.fiat_value_at_purchase && (
                                  <p className="text-xs text-muted-foreground">${position.fiat_value_at_purchase.toFixed(2)}</p>
                                )}
                              </div>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                
                {/* Actions */}
                <div className="grid grid-cols-3 gap-2.5">
                  <Link to="/app/deposit" className="w-full">
                    <Button variant="outline" className="w-full flex flex-col items-center gap-1.5 h-auto py-3.5 rounded-2xl border-border/30">
                      <ArrowUpFromLine className="w-5 h-5 text-accent" /><span className="text-[10px] font-medium">Deposit</span>
                    </Button>
                  </Link>
                  <Button variant="outline" className="flex flex-col items-center gap-1.5 h-auto py-3.5 rounded-2xl border-border/30" onClick={() => onToast('Send coming soon!')}>
                    <Send className="w-5 h-5 text-blue-400" /><span className="text-[10px] font-medium">Send</span>
                  </Button>
                  <Button variant="outline" className="flex flex-col items-center gap-1.5 h-auto py-3.5 rounded-2xl border-border/30" onClick={() => setShowQRModal(true)}>
                    <QrCode className="w-5 h-5 text-violet-400" /><span className="text-[10px] font-medium">Receive</span>
                  </Button>
                </div>
                
                {/* Transactions */}
                <div>
                  <h3 className="font-semibold text-sm mb-3">Transaction History</h3>
                  {filteredTransactions.length === 0 ? (
                    <EmptyState type="transactions" title="No Transactions" description="Your transaction history will appear here" className="py-6" />
                  ) : (
                    <div className="space-y-1.5">
                      {filteredTransactions.map((tx) => {
                        const isDeposit = tx.type === 'deposit' || tx.type === 'receive';
                        return (
                          <div key={tx.id} className="flex items-center gap-3 p-3 bg-card rounded-xl border border-border/30">
                            <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", isDeposit ? "bg-success/10" : "bg-destructive/10")}>
                              {isDeposit ? <ArrowDownToLine className="w-4 h-4 text-success" /> : <ArrowUpFromLine className="w-4 h-4 text-destructive" />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm capitalize">{tx.type}</p>
                              <p className="text-[10px] text-muted-foreground">{new Date(tx.created_at).toLocaleDateString()}</p>
                            </div>
                            <div className="text-right">
                              <p className={cn("text-sm font-semibold tabular-nums", isDeposit ? "text-success" : "text-foreground")}>
                                {isDeposit ? '+' : '-'}{tx.amount.toFixed(4)}
                              </p>
                              <p className={cn("text-[10px] capitalize", tx.status === 'completed' ? 'text-success' : tx.status === 'failed' ? 'text-destructive' : 'text-warning')}>
                                {tx.status}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      
      {/* QR Modal */}
      <AnimatePresence>
        {showQRModal && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[60]" onClick={() => setShowQRModal(false)} />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[60] bg-card rounded-2xl p-6 max-w-sm mx-auto border border-border/30"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg">Receive {selectedToken?.symbol}</h3>
                <button onClick={() => setShowQRModal(false)} className="p-2 rounded-xl hover:bg-secondary"><X className="w-5 h-5" /></button>
              </div>
              <div className="bg-white rounded-xl p-4 mb-4 flex items-center justify-center">
                <div className="w-48 h-48 bg-gray-100 rounded-lg flex items-center justify-center">
                  <QrCode className="w-20 h-20 text-gray-400" />
                </div>
              </div>
              <div className="bg-secondary/50 rounded-xl p-3">
                <p className="text-xs text-muted-foreground mb-1">Wallet Address</p>
                <p className="text-xs font-mono break-all">{walletAddress}</p>
              </div>
              <Button className="w-full mt-3 rounded-xl" onClick={() => { navigator.clipboard.writeText(walletAddress); onToast('Address copied!', 'success'); }}>
                <Copy className="w-4 h-4 mr-2" />Copy Address
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
      </div>
      <TokenDetailsModal token={selectedToken} transactions={transactions} isFavorite={selectedToken ? isFavorite(selectedToken.symbol) : false} onToggleFavorite={toggleFavorite} onClose={handleClose} />
    </div>
  );
}
