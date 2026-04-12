import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Link } from 'react-router-dom';
import { Wallet as WalletIcon, ChevronDown, ChevronUp, X, QrCode, Send, ArrowDownToLine, ArrowUpFromLine, Clock, TrendingUp, TrendingDown } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { TokenRow } from '@/components/TokenRow';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { TokenRowSkeleton } from '@/components/VaultSkeleton';
import { Sparkline } from '@/components/Sparkline';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import { 
  fetchTokens, 
  fetchUserWallet,
  fetchWalletHoldings,
  fetchPositions,
  fetchTransactions,
  type Token, 
  type WalletHolding,
  type Position,
  type Transaction,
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
  const [walletAddress, setWalletAddress] = useState('0x742d35Cc6634C0532925a3b844Bc9e7595f8f0F6');
  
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
      } catch (error) { console.error('Failed to load data:', error); }
      finally { setIsLoading(false); }
    };
    loadData();
  }, [user, initialTokenId]);

  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => t.symbol.toLowerCase() === token.toLowerCase() ? { ...t, price, change24h } : t));
    setSelectedToken(prev => prev && prev.symbol.toLowerCase() === token.toLowerCase() ? { ...prev, price, change24h } : prev);
  }, []));
  
  const handleTokenClick = (token: Token, holding?: WalletHolding) => {
    setSelectedToken(token); setSelectedHolding(holding || null); setShowLotsBreakdown(false);
  };
  const handleClose = () => { setSelectedToken(null); setSelectedHolding(null); setShowLotsBreakdown(false); };
  
  const filteredTransactions = selectedToken ? transactions.filter(tx => tx.token.toLowerCase() === selectedToken.symbol.toLowerCase()) : [];
  const tokenPositions = selectedToken ? positions.filter(p => p.token.toLowerCase() === selectedToken.symbol.toLowerCase()) : [];
  const totalValue = holdings.reduce((sum, holding) => {
    const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
    return token ? sum + holding.total_qty * token.price : sum;
  }, 0);
  
  return (
    <div className="min-h-screen bg-background relative">
      <div className="bg-atmosphere" />
      <TopBar title="Wallet" />
      
      <div className="px-5 py-4 space-y-5 max-w-lg mx-auto pb-28 relative z-10">
        {/* Portfolio Summary */}
        {!isLoading && holdings.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
            className="gradient-portfolio rounded-2xl p-5 relative overflow-hidden glow-gold"
          >
            <p className="section-label">Total Balance</p>
            <p className="font-display text-3xl font-bold tabular-nums mt-1.5 tracking-tight">
              <span className="text-primary text-lg font-light align-top mr-0.5">$</span>
              {totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-muted-foreground mt-1">{holdings.length} asset{holdings.length !== 1 ? 's' : ''}</p>
          </motion.div>
        )}
        
        {/* Token List */}
        <div>
          <span className="section-label mb-3 block">Holdings</span>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => <TokenRowSkeleton key={i} />)
          ) : holdings.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-primary/10 flex items-center justify-center">
                <WalletIcon className="w-6 h-6 text-primary" strokeWidth={1.5} />
              </div>
              <h3 className="font-display font-semibold text-lg mb-2">No Assets Yet</h3>
              <p className="text-sm mb-6">Buy your first crypto to get started</p>
              <div className="flex flex-col gap-3 items-center">
                <Link to="/app/deposit">
                  <Button size="lg" className="px-8">
                    <ArrowDownToLine className="w-4 h-4 mr-2" />
                    Add Funds
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            holdings.map((holding, index) => {
              const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
              if (!token) return null;
              return (
                <motion.div key={holding.token} initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: index * 0.05 }}>
                  <TokenRow token={token} balance={holding.total_qty} daysHeld={holding.days_held} onClick={() => handleTokenClick(token, holding)} />
                </motion.div>
              );
            })
          )}
        </div>
      </div>
      
      {/* Token Detail Modal */}
      <AnimatePresence>
        {selectedToken && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50" onClick={handleClose} />
            <motion.div
              initial={{ opacity: 0, y: '100%' }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 top-16 z-50 bg-background rounded-t-2xl overflow-y-auto border-t border-border/30"
            >
              <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 px-5 py-4 border-b border-border/30">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <TokenIcon symbol={selectedToken.symbol} icon={selectedToken.icon} color={selectedToken.color} size="lg" />
                    <div>
                      <h2 className="font-display text-xl font-semibold">{selectedToken.name}</h2>
                      <p className="text-muted-foreground text-sm font-mono">{selectedToken.symbol}</p>
                    </div>
                  </div>
                  <button onClick={handleClose} className="p-2 rounded-lg hover:bg-secondary transition-colors"><X className="w-5 h-5" strokeWidth={1.5} /></button>
                </div>
              </div>
              
              <div className="p-5 space-y-6 pb-safe">
                {selectedHolding && (
                  <div className="text-center py-4">
                    <p className="section-label mb-1">Your Balance</p>
                    <p className="font-display text-4xl font-bold tabular-nums tracking-tight">
                      ${(selectedHolding.total_qty * selectedToken.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <p className="text-muted-foreground mt-1 font-mono text-sm">
                      {selectedHolding.total_qty.toLocaleString(undefined, { maximumFractionDigits: 6 })} {selectedToken.symbol}
                    </p>
                    <div className="flex items-center justify-center gap-2 mt-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
                        <Clock className="w-3 h-3" strokeWidth={1.5} />
                        {selectedHolding.days_held} days held
                      </span>
                    </div>
                  </div>
                )}
                
                <div className="bg-card rounded-xl p-4 border border-border/50">
                  <div className="flex items-center justify-between mb-4">
                    <span className="font-display text-2xl font-semibold tabular-nums">${selectedToken.price.toLocaleString()}</span>
                    <span className={cn(
                      "inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-sm font-medium",
                      selectedToken.change24h >= 0 ? "bg-success/10 text-success" : "bg-destructive/10 text-destructive"
                    )}>
                      {selectedToken.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {selectedToken.change24h >= 0 ? '+' : ''}{selectedToken.change24h.toFixed(2)}%
                    </span>
                  </div>
                  <Sparkline data={selectedToken.sparkline} width={320} height={80} color={selectedToken.change24h >= 0 ? 'hsl(152, 60%, 48%)' : 'hsl(348, 90%, 50%)'} />
                  <p className="text-xs text-muted-foreground text-center mt-2">7 Day Price</p>
                </div>
                
                {tokenPositions.length > 1 && (
                  <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
                    <button onClick={() => setShowLotsBreakdown(!showLotsBreakdown)} className="w-full flex items-center justify-between p-4">
                      <span className="font-medium text-sm">Position Breakdown</span>
                      {showLotsBreakdown ? <ChevronUp className="w-5 h-5 text-muted-foreground" /> : <ChevronDown className="w-5 h-5 text-muted-foreground" />}
                    </button>
                    <AnimatePresence>
                      {showLotsBreakdown && (
                        <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                          <div className="px-4 pb-4 space-y-3">
                            {tokenPositions.map((position) => (
                              <LotRow key={position.id} position={position} symbol={selectedToken.symbol} />
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
                
                <div className="grid grid-cols-3 gap-2">
                  <Link to="/app/deposit" className="w-full">
                    <Button variant="outline" className="w-full flex flex-col items-center gap-2 h-auto py-4 rounded-xl">
                      <ArrowUpFromLine className="w-5 h-5" strokeWidth={1.5} /><span className="text-xs">Deposit</span>
                    </Button>
                  </Link>
                  <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl" onClick={() => onToast('Send feature coming soon!')}>
                    <Send className="w-5 h-5" strokeWidth={1.5} /><span className="text-xs">Send</span>
                  </Button>
                  <Button variant="outline" className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl" onClick={() => setShowQRModal(true)}>
                    <QrCode className="w-5 h-5" strokeWidth={1.5} /><span className="text-xs">Receive</span>
                  </Button>
                </div>
                
                <div>
                  <span className="section-label mb-3 block">Transaction History</span>
                  {filteredTransactions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8 text-sm">No transactions yet</p>
                  ) : (
                    <div className="space-y-1">
                      {filteredTransactions.map((tx) => (
                        <TransactionRow key={tx.id} transaction={tx} symbol={selectedToken.symbol} />
                      ))}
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
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-background/80 backdrop-blur-sm z-[60]" onClick={() => setShowQRModal(false)} />
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.95 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[60] bg-card rounded-2xl p-6 max-w-sm mx-auto border border-border/50"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-display font-semibold text-lg">Receive {selectedToken?.symbol}</h3>
                <button onClick={() => setShowQRModal(false)} className="p-2 rounded-lg hover:bg-secondary"><X className="w-5 h-5" strokeWidth={1.5} /></button>
              </div>
              <div className="bg-secondary rounded-xl p-4 mb-4">
                <p className="text-xs text-muted-foreground font-mono break-all">{walletAddress}</p>
              </div>
              <Button className="w-full" onClick={() => { navigator.clipboard.writeText(walletAddress); onToast('Address copied!', 'success'); }}>
                Copy Address
              </Button>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}

function LotRow({ position, symbol }: { position: Position; symbol: string }) {
  return (
    <div className="flex items-center justify-between py-2 border-b border-border/30 last:border-0">
      <div>
        <p className="text-sm font-medium tabular-nums">{position.qty.toFixed(6)} {symbol}</p>
        <p className="text-xs text-muted-foreground">{new Date(position.acquired_at).toLocaleDateString()}</p>
      </div>
      {position.fiat_value_at_purchase && (
        <p className="text-sm text-muted-foreground font-mono tabular-nums">${position.fiat_value_at_purchase.toFixed(2)}</p>
      )}
    </div>
  );
}

function TransactionRow({ transaction, symbol }: { transaction: Transaction; symbol: string }) {
  const isDeposit = ['deposit', 'receive'].includes(transaction.type);
  return (
    <div className="flex items-center justify-between py-3 border-b border-border/30 last:border-0">
      <div className="flex items-center gap-3">
        <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center",
          isDeposit ? "bg-success/10" : "bg-destructive/10"
        )}>
          {isDeposit ? <ArrowDownToLine className="w-4 h-4 text-success" strokeWidth={1.5} /> : <ArrowUpFromLine className="w-4 h-4 text-destructive" strokeWidth={1.5} />}
        </div>
        <div>
          <p className="text-sm font-medium capitalize">{transaction.type}</p>
          <p className="text-xs text-muted-foreground">{new Date(transaction.created_at).toLocaleDateString()}</p>
        </div>
      </div>
      <div className="text-right">
        <p className={cn("text-sm font-medium tabular-nums font-mono", isDeposit ? "text-success" : "text-destructive")}>
          {isDeposit ? '+' : '-'}{transaction.amount} {symbol}
        </p>
        <span className={cn("text-[10px] font-medium px-1.5 py-0.5 rounded-full uppercase tracking-wide",
          transaction.status === 'completed' ? "bg-success/10 text-success" :
          transaction.status === 'pending' ? "bg-warning/10 text-warning" :
          "bg-destructive/10 text-destructive"
        )}>
          {transaction.status}
        </span>
      </div>
    </div>
  );
}
