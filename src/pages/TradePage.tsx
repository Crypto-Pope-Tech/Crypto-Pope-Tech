import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Loader2, Search } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { MarketTokenRow } from '@/components/TokenRow';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { TokenRowSkeleton } from '@/components/VaultSkeleton';
import { Sparkline } from '@/components/Sparkline';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { fetchTokens, submitTrade, type Token } from '@/lib/supabaseApi';
import { useAuth } from '@/hooks/useAuth';
import { useRealtimePrices } from '@/hooks/useRealtimePrices';
import { cn } from '@/lib/utils';

interface TradePageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function TradePage({ onToast }: TradePageProps) {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [showTradeModal, setShowTradeModal] = useState(false);
  const [tradeType, setTradeType] = useState<'buy' | 'sell'>('buy');
  const [orderType, setOrderType] = useState<'market' | 'limit'>('market');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  useEffect(() => {
    const loadTokens = async () => {
      try {
        const data = await fetchTokens();
        setTokens(data);
      } catch (error) {
        console.error('Failed to load tokens:', error);
        onToast('Failed to load tokens', 'error');
      } finally {
        setIsLoading(false);
      }
    };
    loadTokens();
  }, []);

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
  
  const filteredTokens = tokens.filter(token =>
    token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token);
    setShowTradeModal(true);
    setAmount('');
    setIsSuccess(false);
  };
  
  const handleSubmitTrade = async () => {
    if (!selectedToken || !amount) return;
    
    if (!user) {
      onToast('Please log in to trade', 'error');
      return;
    }
    
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      onToast('Please enter a valid amount', 'error');
      return;
    }
    
    setIsSubmitting(true);
    try {
      const result = await submitTrade({
        token: selectedToken.symbol,
        side: tradeType,
        fiatAmount: numAmount,
        price: selectedToken.price,
      });
      
      if (!result.success) {
        onToast(result.error || 'Trade failed', 'error');
        setIsSubmitting(false);
        return;
      }
      
      setIsSuccess(true);
      setTimeout(() => {
        setShowTradeModal(false);
        setIsSuccess(false);
        setAmount('');
        onToast(`${tradeType === 'buy' ? 'Bought' : 'Sold'} $${numAmount} of ${selectedToken.symbol}`, 'success');
      }, 1500);
    } catch (error: any) {
      console.error('Trade error:', error);
      onToast(error?.message || 'Trade failed. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };
  
  const cryptoAmount = selectedToken && amount 
    ? (parseFloat(amount) / selectedToken.price).toFixed(6)
    : '0.000000';
  
  return (
    <div className="min-h-screen bg-background">
      <TopBar title="Trade" />
      
      <div className="px-5 py-4 space-y-4 max-w-lg mx-auto pb-28">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search tokens..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-12 rounded-xl bg-card border-border/40 focus:border-primary/30"
          />
        </div>
        
        {/* Market List */}
        <section>
          <h3 className="font-semibold text-sm mb-3">Markets</h3>
          
          <div className="space-y-1.5">
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TokenRowSkeleton key={i} />
              ))
            ) : filteredTokens.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <p>No tokens found</p>
              </div>
            ) : (
              filteredTokens.map((token) => (
                <MarketTokenRow
                  key={token.id}
                  token={token}
                  onClick={() => handleTokenSelect(token)}
                />
              ))
            )}
          </div>
        </section>
      </div>
      
      {/* Trade Modal */}
      <AnimatePresence>
        {showTradeModal && selectedToken && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => !isSubmitting && setShowTradeModal(false)}
            />
            
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-6 pb-safe"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <TokenIcon 
                    symbol={selectedToken.symbol} 
                    icon={selectedToken.icon} 
                    color={selectedToken.color} 
                    size="lg"
                  />
                  <div>
                    <h2 className="text-xl font-bold">{selectedToken.symbol}</h2>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground text-sm">
                        ${selectedToken.price.toLocaleString()}
                      </span>
                      <span className={cn(
                        "text-xs font-medium",
                        selectedToken.change24h >= 0 ? "text-success" : "text-destructive"
                      )}>
                        {selectedToken.change24h >= 0 ? '+' : ''}{selectedToken.change24h.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => !isSubmitting && setShowTradeModal(false)}
                  disabled={isSubmitting}
                  className="p-2 rounded-xl hover:bg-secondary transition-colors"
                  aria-label="Close"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              {/* Price Chart */}
              <div className="mb-6">
                <div className="flex items-center gap-2 mb-3">
                  {['1H', '4H', '1D', '1W'].map((tf) => (
                    <button
                      key={tf}
                      className="px-3 py-1.5 rounded-lg text-xs font-medium bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {tf}
                    </button>
                  ))}
                </div>
                <div className="bg-secondary/50 rounded-xl p-3 h-40 relative overflow-hidden">
                  {/* Candlestick-style chart using sparkline data */}
                  <div className="absolute inset-0 p-3">
                    <Sparkline 
                      data={selectedToken.sparkline} 
                      width={320} 
                      height={130} 
                      color={selectedToken.change24h >= 0 ? 'hsl(142, 71%, 45%)' : 'hsl(0, 72%, 51%)'}
                    />
                  </div>
                  {/* Price axis */}
                  <div className="absolute right-2 top-3 bottom-3 flex flex-col justify-between">
                    <span className="text-[9px] text-muted-foreground tabular-nums">
                      ${(selectedToken.price * 1.02).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-muted-foreground tabular-nums">
                      ${selectedToken.price.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                    <span className="text-[9px] text-muted-foreground tabular-nums">
                      ${(selectedToken.price * 0.98).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                  {/* Volume bars at bottom */}
                  <div className="absolute bottom-3 left-3 right-12 h-6 flex items-end gap-[2px]">
                    {selectedToken.sparkline.slice(-20).map((val, i, arr) => {
                      const max = Math.max(...arr);
                      const min = Math.min(...arr);
                      const height = max === min ? 50 : ((val - min) / (max - min)) * 100;
                      const prevVal = arr[i - 1] || val;
                      return (
                        <div
                          key={i}
                          className={cn(
                            "flex-1 rounded-sm min-h-[2px]",
                            val >= prevVal ? "bg-success/40" : "bg-destructive/40"
                          )}
                          style={{ height: `${Math.max(height * 0.6, 8)}%` }}
                        />
                      );
                    })}
                  </div>
                </div>
                {/* 24h Stats */}
                <div className="grid grid-cols-3 gap-2 mt-3">
                  <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-muted-foreground">24h High</p>
                    <p className="text-xs font-medium tabular-nums">
                      ${(selectedToken.price * 1.015).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-muted-foreground">24h Low</p>
                    <p className="text-xs font-medium tabular-nums">
                      ${(selectedToken.price * 0.985).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </p>
                  </div>
                  <div className="bg-secondary/50 rounded-lg p-2 text-center">
                    <p className="text-[10px] text-muted-foreground">24h Vol</p>
                    <p className="text-xs font-medium tabular-nums">
                      ${(selectedToken.price * 1250).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </p>
                  </div>
                </div>
              </div>
              
              {isSuccess ? (
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="flex flex-col items-center justify-center py-8"
                >
                  <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
                    <Check className="w-8 h-8 text-success" />
                  </div>
                  <h3 className="text-lg font-semibold">Order Executed!</h3>
                  <p className="text-muted-foreground">
                    {tradeType === 'buy' ? 'Bought' : 'Sold'} {cryptoAmount} {selectedToken.symbol}
                  </p>
                </motion.div>
              ) : (
                <>
                  {/* Buy/Sell Toggle */}
                  <div className="flex bg-secondary rounded-xl p-1 mb-5">
                    {(['buy', 'sell'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setTradeType(type)}
                        className={cn(
                          "flex-1 py-3 rounded-lg font-semibold transition-all",
                          tradeType === type
                            ? type === 'buy'
                              ? 'bg-success text-white'
                              : 'bg-destructive text-white'
                            : 'text-muted-foreground'
                        )}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    ))}
                  </div>
                  
                  {/* Order Type Toggle */}
                  <div className="flex gap-2 mb-5">
                    {(['market', 'limit'] as const).map((type) => (
                      <button
                        key={type}
                        onClick={() => setOrderType(type)}
                        className={cn(
                          "px-4 py-2 rounded-lg text-sm font-medium transition-all",
                          orderType === type
                            ? 'bg-foreground text-background'
                            : 'bg-secondary text-muted-foreground'
                        )}
                      >
                        {type.charAt(0).toUpperCase() + type.slice(1)}
                      </button>
                    ))}
                  </div>
                  
                  {/* Amount Input */}
                  <div className="mb-5">
                    <label className="text-sm font-medium text-muted-foreground mb-2 block">
                      Amount (USD)
                    </label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-semibold">
                        $
                      </span>
                      <input
                        type="number"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        placeholder="0.00"
                        className="w-full h-14 pl-8 pr-4 bg-secondary rounded-xl text-2xl font-semibold focus:outline-none focus:ring-2 focus:ring-accent"
                        min="0"
                        step="0.01"
                      />
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      ≈ {cryptoAmount} {selectedToken.symbol}
                    </p>
                  </div>
                  
                  {/* Quick Amount Buttons */}
                  <div className="flex gap-2 mb-6">
                    {[25, 50, 100, 500].map((preset) => (
                      <button
                        key={preset}
                        onClick={() => setAmount(preset.toString())}
                        className="flex-1 py-2.5 rounded-lg bg-secondary text-sm font-medium hover:bg-muted transition-colors"
                      >
                        ${preset}
                      </button>
                    ))}
                  </div>
                  
                  {/* Submit Button */}
                  <Button
                    onClick={handleSubmitTrade}
                    disabled={!amount || parseFloat(amount) <= 0 || isSubmitting}
                    className={cn(
                      "w-full h-14 rounded-xl text-lg font-semibold",
                      tradeType === 'buy'
                        ? 'bg-success hover:bg-success/90 text-white'
                        : 'bg-destructive hover:bg-destructive/90 text-white'
                    )}
                  >
                    {isSubmitting ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      `${tradeType === 'buy' ? 'Buy' : 'Sell'} ${selectedToken.symbol}`
                    )}
                  </Button>
                  
                </>
              )}
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
