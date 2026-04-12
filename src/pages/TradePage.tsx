import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Loader2, Search } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { MarketTokenRow } from '@/components/TokenRow';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { TokenRowSkeleton } from '@/components/VaultSkeleton';
import { Sparkline } from '@/components/Sparkline';
import { Button } from '@/components/ui/button';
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

  useRealtimePrices(useCallback((token, price, change24h) => {
    setTokens(prev => prev.map(t => t.symbol.toLowerCase() === token.toLowerCase() ? { ...t, price, change24h } : t));
    setSelectedToken(prev => prev && prev.symbol.toLowerCase() === token.toLowerCase() ? { ...prev, price, change24h } : prev);
  }, []));
  
  const filteredTokens = tokens.filter(token =>
    token.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    token.symbol.toLowerCase().includes(searchQuery.toLowerCase())
  );
  
  const handleTokenSelect = (token: Token) => {
    setSelectedToken(token); setShowTradeModal(true); setAmount(''); setIsSuccess(false);
  };
  
  const handleSubmitTrade = async () => {
    if (!selectedToken || !amount || !user) return;
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) { onToast('Please enter a valid amount', 'error'); return; }
    
    setIsSubmitting(true);
    try {
      const result = await submitTrade({ token: selectedToken.symbol, side: tradeType, fiatAmount: numAmount, price: selectedToken.price });
      if (!result.success) { onToast(result.error || 'Trade failed', 'error'); setIsSubmitting(false); return; }
      setIsSuccess(true);
      setTimeout(() => {
        setShowTradeModal(false); setIsSuccess(false); setAmount('');
        onToast(`${tradeType === 'buy' ? 'Bought' : 'Sold'} $${numAmount} of ${selectedToken.symbol}`, 'success');
      }, 1500);
    } catch (error: any) {
      console.error('Trade error:', error);
      onToast(error?.message || 'Trade failed. Please try again.', 'error');
    } finally { setIsSubmitting(false); }
  };
  
  const cryptoAmount = selectedToken && amount ? (parseFloat(amount) / selectedToken.price).toFixed(6) : '0.000000';
  
  return (
    <div className="min-h-screen bg-background relative">
      <div className="bg-atmosphere" />
      <TopBar title="Trade" />
      
      <div className="px-5 py-4 space-y-4 max-w-lg mx-auto pb-28 relative z-10">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="Search tokens..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-11 pl-10 pr-4 rounded-xl bg-transparent border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/10 transition-all"
          />
        </div>
        
        {/* Market List */}
        <section>
          <span className="section-label mb-3 block">Markets</span>
          <div>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => <TokenRowSkeleton key={i} />)
            ) : filteredTokens.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground"><p className="text-sm">No tokens found</p></div>
            ) : (
              filteredTokens.map((token) => (
                <MarketTokenRow key={token.id} token={token} onClick={() => handleTokenSelect(token)} />
              ))
            )}
          </div>
        </section>
      </div>
      
      {/* Trade Modal */}
      <AnimatePresence>
        {showTradeModal && selectedToken && (
          <>
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50" onClick={() => !isSubmitting && setShowTradeModal(false)} />
            <motion.div
              initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-5 pb-safe border-t border-border/30"
            >
              {/* Header */}
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <TokenIcon symbol={selectedToken.symbol} icon={selectedToken.icon} color={selectedToken.color} size="lg" />
                  <div>
                    <h2 className="font-display text-xl font-semibold">{selectedToken.symbol}</h2>
                    <div className="flex items-center gap-2">
                      <span className="text-muted-foreground text-sm font-mono">${selectedToken.price.toLocaleString()}</span>
                      <span className={cn("text-xs font-medium", selectedToken.change24h >= 0 ? "text-success" : "text-destructive")}>
                        {selectedToken.change24h >= 0 ? '+' : ''}{selectedToken.change24h.toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
                <button onClick={() => !isSubmitting && setShowTradeModal(false)} disabled={isSubmitting}
                  className="p-2 rounded-lg hover:bg-secondary transition-colors"><X className="w-5 h-5" strokeWidth={1.5} /></button>
              </div>
              
              {/* Chart */}
              <div className="mb-5">
                <div className="bg-secondary/30 rounded-xl p-3 h-32 relative overflow-hidden">
                  <Sparkline data={selectedToken.sparkline} width={320} height={110}
                    color={selectedToken.change24h >= 0 ? 'hsl(152, 60%, 48%)' : 'hsl(348, 90%, 50%)'} />
                </div>
                <div className="grid grid-cols-3 gap-2 mt-2">
                  {[
                    { label: '24h High', val: `$${(selectedToken.price * 1.015).toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
                    { label: '24h Low', val: `$${(selectedToken.price * 0.985).toLocaleString(undefined, { maximumFractionDigits: 2 })}` },
                    { label: '24h Vol', val: `$${(selectedToken.price * 1250).toLocaleString(undefined, { maximumFractionDigits: 0 })}` },
                  ].map(s => (
                    <div key={s.label} className="bg-secondary/30 rounded-lg p-2 text-center">
                      <p className="text-[10px] text-muted-foreground">{s.label}</p>
                      <p className="text-xs font-medium tabular-nums font-mono">{s.val}</p>
                    </div>
                  ))}
                </div>
              </div>
              
              {isSuccess ? (
                <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="flex flex-col items-center justify-center py-8">
                  <div className="w-14 h-14 rounded-full bg-success/10 flex items-center justify-center mb-3">
                    <Check className="w-7 h-7 text-success" strokeWidth={1.5} />
                  </div>
                  <h3 className="font-display text-lg font-semibold">Order Executed!</h3>
                  <p className="text-muted-foreground text-sm">{tradeType === 'buy' ? 'Bought' : 'Sold'} {cryptoAmount} {selectedToken.symbol}</p>
                </motion.div>
              ) : (
                <>
                  {/* Buy/Sell Toggle */}
                  <div className="flex bg-secondary/50 rounded-full p-1 mb-4">
                    {(['buy', 'sell'] as const).map((type) => (
                      <button key={type} onClick={() => setTradeType(type)}
                        className={cn("flex-1 py-2.5 rounded-full text-sm font-semibold transition-all",
                          tradeType === type
                            ? type === 'buy' ? 'bg-success text-success-foreground' : 'bg-destructive text-destructive-foreground'
                            : 'text-muted-foreground'
                        )}>{type.charAt(0).toUpperCase() + type.slice(1)}</button>
                    ))}
                  </div>
                  
                  {/* Order Type */}
                  <div className="flex gap-2 mb-4">
                    {(['market', 'limit'] as const).map((type) => (
                      <button key={type} onClick={() => setOrderType(type)}
                        className={cn("px-4 py-2 rounded-full text-xs font-medium transition-all border",
                          orderType === type ? 'border-primary/30 bg-primary/5 text-primary' : 'border-border text-muted-foreground'
                        )}>{type.charAt(0).toUpperCase() + type.slice(1)}</button>
                    ))}
                  </div>
                  
                  {/* Amount Input */}
                  <div className="mb-4">
                    <label className="section-label mb-2 block">Amount (USD)</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground font-display font-semibold">$</span>
                      <input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
                        className="w-full h-14 pl-8 pr-4 bg-transparent border border-border rounded-xl font-display text-2xl font-semibold focus:outline-none focus:border-primary/40 focus:ring-1 focus:ring-primary/10" min="0" step="0.01" />
                    </div>
                    <p className="text-sm text-muted-foreground mt-1.5 font-mono">≈ {cryptoAmount} {selectedToken.symbol}</p>
                  </div>
                  
                  {/* Quick Amount */}
                  <div className="flex gap-2 mb-5">
                    {[25, 50, 100, 500].map((preset) => (
                      <button key={preset} onClick={() => setAmount(preset.toString())}
                        className="flex-1 py-2 rounded-full border border-border text-xs font-mono font-medium hover:border-primary/25 transition-colors">${preset}</button>
                    ))}
                  </div>
                  
                  <Button onClick={handleSubmitTrade} disabled={!amount || parseFloat(amount) <= 0 || isSubmitting} size="lg"
                    className={cn("w-full",
                      tradeType === 'buy' ? 'bg-success hover:bg-success/90 text-success-foreground shadow-green' : 'bg-destructive hover:bg-destructive/90 text-destructive-foreground'
                    )}>
                    {isSubmitting ? <Loader2 className="w-5 h-5 animate-spin" /> : `${tradeType === 'buy' ? 'Buy' : 'Sell'} ${selectedToken.symbol}`}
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
