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
        if (!wallet) {
          setIsLoading(false);
          return;
        }
        
        if (wallet.wallet_address) {
          setWalletAddress(wallet.wallet_address);
        }
        
        const [tokensData, holdingsData, positionsData, txData] = await Promise.all([
          fetchTokens(),
          fetchWalletHoldings(wallet.id),
          fetchPositions(wallet.id),
          fetchTransactions(wallet.id),
        ]);
        
        setTokens(tokensData);
        setHoldings(holdingsData);
        setPositions(positionsData);
        setTransactions(txData);
        
        if (initialTokenId) {
          const token = tokensData.find(t => t.id === initialTokenId);
          const holding = holdingsData.find(h => h.token.toLowerCase() === token?.symbol.toLowerCase());
          if (token) {
            setSelectedToken(token);
            setSelectedHolding(holding || null);
          }
        }
      } catch (error) {
        console.error('Failed to load data:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadData();
  }, [user, initialTokenId]);

  // Subscribe to real-time price updates
  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => 
      t.symbol.toLowerCase() === token.toLowerCase() 
        ? { ...t, price, change24h } 
        : t
    ));
    // Also update selected token if it matches
    setSelectedToken(prev => 
      prev && prev.symbol.toLowerCase() === token.toLowerCase()
        ? { ...prev, price, change24h }
        : prev
    );
  }, []));
  
  const handleTokenClick = (token: Token, holding?: WalletHolding) => {
    setSelectedToken(token);
    setSelectedHolding(holding || null);
    setShowLotsBreakdown(false);
  };
  
  const handleClose = () => {
    setSelectedToken(null);
    setSelectedHolding(null);
    setShowLotsBreakdown(false);
  };
  
  const filteredTransactions = selectedToken 
    ? transactions.filter(tx => tx.token.toLowerCase() === selectedToken.symbol.toLowerCase())
    : [];
  
  const tokenPositions = selectedToken
    ? positions.filter(p => p.token.toLowerCase() === selectedToken.symbol.toLowerCase())
    : [];
  
  // Calculate total portfolio value
  const totalValue = holdings.reduce((sum, holding) => {
    const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
    if (!token) return sum;
    return sum + holding.total_qty * token.price;
  }, 0);
  
  return (
    <div className="min-h-screen bg-background">
      <TopBar title="Wallet" />
      
      <div className="px-5 py-4 space-y-5 max-w-lg mx-auto pb-28">
        {/* Portfolio Summary */}
        {!isLoading && holdings.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="gradient-portfolio rounded-2xl p-5 relative overflow-hidden"
          >
            <div className="absolute -top-16 -right-16 w-32 h-32 rounded-full bg-primary/5 blur-3xl" />
            <p className="text-muted-foreground text-xs uppercase tracking-wider font-medium">Total Balance</p>
            <p className="text-3xl font-bold tabular-nums mt-1">
              ${totalValue.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              {holdings.length} asset{holdings.length !== 1 ? 's' : ''}
            </p>
          </motion.div>
        )}
        
        {/* Token List */}
        <div className="space-y-1.5">
          <h3 className="font-semibold text-sm mb-3">Holdings</h3>
          {isLoading ? (
            Array.from({ length: 4 }).map((_, i) => (
              <TokenRowSkeleton key={i} />
            ))
          ) : holdings.length === 0 ? (
            <div className="text-center py-16 text-muted-foreground">
              <WalletIcon className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <h3 className="font-semibold text-lg mb-2">No Assets Yet</h3>
              <p className="text-sm mb-6">Buy your first crypto to get started</p>
              <div className="flex flex-col gap-3 items-center">
                <Link to="/app/deposit">
                  <Button className="bg-accent hover:bg-accent/90 text-accent-foreground rounded-xl px-8 h-12 text-base font-semibold">
                    <ArrowDownToLine className="w-5 h-5 mr-2" />
                    Add Funds
                  </Button>
                </Link>
                <div className="grid grid-cols-3 gap-3 w-full max-w-xs">
                  <Link to="/app/deposit" className="w-full">
                    <Button variant="outline" className="w-full flex flex-col items-center gap-1.5 h-auto py-3 rounded-xl">
                      <ArrowDownToLine className="w-4 h-4" />
                      <span className="text-[10px]">Deposit</span>
                    </Button>
                  </Link>
                  <Link to="/app/withdraw" className="w-full">
                    <Button variant="outline" className="w-full flex flex-col items-center gap-1.5 h-auto py-3 rounded-xl">
                      <ArrowUpFromLine className="w-4 h-4" />
                      <span className="text-[10px]">Withdraw</span>
                    </Button>
                  </Link>
                  <Button variant="outline" className="w-full flex flex-col items-center gap-1.5 h-auto py-3 rounded-xl" onClick={() => onToast('Send feature coming soon!')}>
                    <Send className="w-4 h-4" />
                    <span className="text-[10px]">Send</span>
                  </Button>
                </div>
              </div>
            </div>
          ) : (
            holdings.map((holding, index) => {
              const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
              if (!token) return null;
              
              return (
                <motion.div
                  key={holding.token}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.05 }}
                >
                  <TokenRow
                    token={token}
                    balance={holding.total_qty}
                    daysHeld={holding.days_held}
                    onClick={() => handleTokenClick(token, holding)}
                  />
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={handleClose}
            />
            
            <motion.div
              initial={{ opacity: 0, y: '100%' }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 300 }}
              className="fixed inset-x-0 bottom-0 top-16 z-50 bg-background rounded-t-2xl overflow-y-auto"
            >
              <div className="sticky top-0 bg-background/95 backdrop-blur-sm z-10 px-4 py-4 border-b border-border/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <TokenIcon 
                      symbol={selectedToken.symbol} 
                      icon={selectedToken.icon} 
                      color={selectedToken.color}
                      size="lg" 
                    />
                    <div>
                      <h2 className="text-xl font-bold">{selectedToken.name}</h2>
                      <p className="text-muted-foreground">{selectedToken.symbol}</p>
                    </div>
                  </div>
                  <button
                    onClick={handleClose}
                    className="p-2 rounded-xl hover:bg-secondary transition-colors"
                    aria-label="Close"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>
              
              <div className="p-4 space-y-6 pb-safe">
                {/* Balance */}
                <div className="text-center py-4">
                  {selectedHolding && (
                    <>
                      <p className="text-muted-foreground text-sm mb-1">Your Balance</p>
                      <p className="text-4xl font-bold tabular-nums">
                        ${(selectedHolding.total_qty * selectedToken.price).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </p>
                      <p className="text-muted-foreground mt-1">
                        {selectedHolding.total_qty.toLocaleString(undefined, { maximumFractionDigits: 6 })} {selectedToken.symbol}
                      </p>
                      
                      <div className="flex items-center justify-center gap-2 mt-4">
                        <div className="flex items-center gap-1 px-3 py-1 rounded-lg bg-accent/10 text-accent text-sm font-medium">
                          <Clock className="w-3 h-3" />
                          {selectedHolding.days_held} days held
                        </div>
                      </div>
                    </>
                  )}
                </div>
                
                {/* Price Chart */}
                <div className="bg-card rounded-xl p-4 border border-border/50">
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-2xl font-bold tabular-nums">
                      ${selectedToken.price.toLocaleString()}
                    </span>
                    <div className={cn(
                      "flex items-center gap-1 px-2 py-1 rounded-lg text-sm font-medium",
                      selectedToken.change24h >= 0 
                        ? "bg-success/10 text-success" 
                        : "bg-destructive/10 text-destructive"
                    )}>
                      {selectedToken.change24h >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      {selectedToken.change24h >= 0 ? '+' : ''}{selectedToken.change24h.toFixed(2)}%
                    </div>
                  </div>
                  <Sparkline 
                    data={selectedToken.sparkline} 
                    width={320} 
                    height={80} 
                    color={selectedToken.change24h >= 0 ? 'hsl(142, 71%, 45%)' : 'hsl(0, 72%, 51%)'}
                  />
                  <p className="text-xs text-muted-foreground text-center mt-2">7 Day Price</p>
                </div>
                
                {/* Lots Breakdown */}
                {tokenPositions.length > 1 && (
                  <div className="bg-card rounded-xl border border-border/50 overflow-hidden">
                    <button
                      onClick={() => setShowLotsBreakdown(!showLotsBreakdown)}
                      className="w-full flex items-center justify-between p-4"
                    >
                      <span className="font-medium">Position Breakdown</span>
                      {showLotsBreakdown ? (
                        <ChevronUp className="w-5 h-5 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="w-5 h-5 text-muted-foreground" />
                      )}
                    </button>
                    
                    <AnimatePresence>
                      {showLotsBreakdown && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          className="overflow-hidden"
                        >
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
                
                {/* Action Buttons */}
                <div className="grid grid-cols-3 gap-3">
                  <Link to="/app/deposit" className="w-full">
                    <Button
                      variant="outline"
                      className="w-full flex flex-col items-center gap-2 h-auto py-4 rounded-xl"
                    >
                      <ArrowUpFromLine className="w-5 h-5" />
                      <span className="text-xs">Deposit</span>
                    </Button>
                  </Link>
                  <Button
                    variant="outline"
                    className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl"
                    onClick={() => onToast('Send feature coming soon!')}
                  >
                    <Send className="w-5 h-5" />
                    <span className="text-xs">Send</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex flex-col items-center gap-2 h-auto py-4 rounded-xl"
                    onClick={() => setShowQRModal(true)}
                  >
                    <QrCode className="w-5 h-5" />
                    <span className="text-xs">Receive</span>
                  </Button>
                </div>
                
                {/* Transaction History */}
                <div>
                  <h3 className="font-semibold mb-3">Transaction History</h3>
                  {filteredTransactions.length === 0 ? (
                    <p className="text-center text-muted-foreground py-8">
                      No transactions yet
                    </p>
                  ) : (
                    <div className="space-y-2">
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
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-[60]"
              onClick={() => setShowQRModal(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="fixed inset-x-4 top-1/2 -translate-y-1/2 z-[60] bg-card rounded-2xl p-6 max-w-sm mx-auto"
            >
              <div className="flex justify-between items-center mb-4">
                <h3 className="font-semibold text-lg">Receive {selectedToken?.symbol}</h3>
                <button
                  onClick={() => setShowQRModal(false)}
                  className="p-2 rounded-xl hover:bg-secondary"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <div className="bg-white rounded-xl p-4 mb-4">
                <div className="w-48 h-48 mx-auto bg-gradient-to-br from-foreground/5 to-foreground/10 rounded-lg flex items-center justify-center">
                  <QrCode className="w-32 h-32 text-foreground" />
                </div>
              </div>
              
              <div className="bg-secondary rounded-xl p-3 mb-4">
                <p className="text-xs text-muted-foreground mb-1">Your Address</p>
                <p className="text-sm font-mono break-all">{walletAddress}</p>
              </div>
              
              <Button 
                className="w-full"
                onClick={() => {
                  navigator.clipboard.writeText(walletAddress);
                  onToast('Address copied!', 'success');
                }}
              >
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
  const daysHeld = Math.floor((Date.now() - new Date(position.acquired_at).getTime()) / 86400000);
  
  return (
    <div className="flex items-center justify-between py-2 border-b border-border last:border-0">
      <div>
        <p className="font-medium tabular-nums">{position.qty.toLocaleString()} {symbol}</p>
        <p className="text-xs text-muted-foreground">
          {position.fiat_value_at_purchase ? `Bought @ $${position.fiat_value_at_purchase.toLocaleString()}` : 'Acquired'}
        </p>
      </div>
      <div className="px-2 py-1 rounded-lg bg-accent/10 text-accent text-xs font-medium">
        {daysHeld}d
      </div>
    </div>
  );
}

function TransactionRow({ transaction, symbol }: { transaction: Transaction; symbol: string }) {
  const typeColors: Record<string, string> = {
    deposit: 'text-accent',
    withdrawal: 'text-warning',
    trade: 'text-success',
    transfer: 'text-muted-foreground',
    send: 'text-muted-foreground',
    receive: 'text-success',
  };
  
  const typeIcons: Record<string, React.ElementType> = {
    deposit: ArrowDownToLine,
    withdrawal: ArrowUpFromLine,
    trade: TrendingUp,
    transfer: Send,
    send: Send,
    receive: ArrowDownToLine,
  };
  
  const Icon = typeIcons[transaction.type] || ArrowDownToLine;
  
  return (
    <div className="flex items-center gap-3 py-3 border-b border-border last:border-0">
      <div className={cn("p-2 rounded-xl bg-secondary", typeColors[transaction.type])}>
        <Icon className="w-4 h-4" />
      </div>
      <div className="flex-1">
        <p className="font-medium capitalize">{transaction.type}</p>
        <p className="text-xs text-muted-foreground">
          {new Date(transaction.created_at).toLocaleDateString()}
        </p>
      </div>
      <div className="text-right">
        <p className={cn("font-medium tabular-nums", typeColors[transaction.type])}>
          {transaction.type === 'withdrawal' || transaction.type === 'send' ? '-' : '+'}
          {transaction.amount.toLocaleString()} {symbol}
        </p>
        <p className="text-xs text-muted-foreground capitalize">
          {transaction.status}
        </p>
      </div>
    </div>
  );
}
