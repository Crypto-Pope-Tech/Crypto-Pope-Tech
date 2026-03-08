import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowDownUp, Loader2, Check, ChevronDown } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { TokenIcon } from '@/components/ui/TokenIcon';
import { useAuth } from '@/hooks/useAuth';
import { fetchTokens, fetchUserWallet, fetchWalletHoldings, type Token, type WalletHolding } from '@/lib/supabaseApi';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface SwapPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function SwapPage({ onToast }: SwapPageProps) {
  const { user } = useAuth();
  const [tokens, setTokens] = useState<Token[]>([]);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [fromToken, setFromToken] = useState<Token | null>(null);
  const [toToken, setToToken] = useState<Token | null>(null);
  const [fromAmount, setFromAmount] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSwapping, setIsSwapping] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [showFromPicker, setShowFromPicker] = useState(false);
  const [showToPicker, setShowToPicker] = useState(false);

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;
    try {
      const wallet = await fetchUserWallet(user.id);
      const [tokensData, holdingsData] = await Promise.all([
        fetchTokens(),
        wallet ? fetchWalletHoldings(wallet.id) : Promise.resolve([]),
      ]);
      setTokens(tokensData);
      setHoldings(holdingsData);
      if (tokensData.length >= 2) {
        setFromToken(tokensData[0]);
        setToToken(tokensData[1]);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const toAmount = fromToken && toToken && fromAmount
    ? ((parseFloat(fromAmount) * fromToken.price) / toToken.price).toFixed(6)
    : '0.000000';

  const rate = fromToken && toToken
    ? (fromToken.price / toToken.price).toFixed(6)
    : '0';

  const fromHolding = fromToken
    ? holdings.find(h => h.token.toUpperCase() === fromToken.symbol.toUpperCase())
    : null;

  const handleSwapDirection = () => {
    setFromToken(toToken);
    setToToken(fromToken);
    setFromAmount('');
  };

  const handleSwap = async () => {
    if (!fromToken || !toToken || !fromAmount || !user) return;
    const num = parseFloat(fromAmount);
    if (isNaN(num) || num <= 0) return;

    setIsSwapping(true);
    try {
      // Use trade edge function for swap
      const { data, error } = await supabase.functions.invoke('create-trade-order', {
        body: {
          token: fromToken.symbol,
          side: 'sell',
          fiat_amount: num * fromToken.price,
          price: fromToken.price,
        },
      });

      if (error) throw error;

      // Buy the target token
      const { error: err2 } = await supabase.functions.invoke('create-trade-order', {
        body: {
          token: toToken.symbol,
          side: 'buy',
          fiat_amount: num * fromToken.price,
          price: toToken.price,
        },
      });

      if (err2) throw err2;

      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setFromAmount('');
        onToast(`Swapped ${fromAmount} ${fromToken.symbol} → ${toAmount} ${toToken.symbol}`, 'success');
        loadData();
      }, 1500);
    } catch (e: any) {
      onToast(e.message || 'Swap failed', 'error');
    } finally {
      setIsSwapping(false);
    }
  };

  const TokenPicker = ({ show, onClose, onSelect, exclude }: {
    show: boolean; onClose: () => void; onSelect: (t: Token) => void; exclude?: string;
  }) => (
    <AnimatePresence>
      {show && (
        <>
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50" onClick={onClose} />
          <motion.div
            initial={{ opacity: 0, y: 100 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 100 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl p-6 pb-safe max-w-lg mx-auto max-h-[60vh] overflow-y-auto"
          >
            <h3 className="font-semibold text-lg mb-4">Select Token</h3>
            <div className="space-y-2">
              {tokens.filter(t => t.symbol !== exclude).map(token => (
                <button
                  key={token.id}
                  onClick={() => { onSelect(token); onClose(); }}
                  className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-secondary transition-colors"
                >
                  <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="md" />
                  <div className="text-left flex-1">
                    <p className="font-semibold">{token.name}</p>
                    <p className="text-xs text-muted-foreground">{token.symbol}</p>
                  </div>
                  <p className="text-sm font-medium">${token.price.toLocaleString()}</p>
                </button>
              ))}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );

  return (
    <div className="min-h-screen bg-background pb-24">
      <TopBar title="Swap" showBack />

      <div className="px-4 py-4 space-y-6 max-w-lg mx-auto">
        {isSuccess ? (
          <motion.div initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center justify-center py-16">
            <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mb-4">
              <Check className="w-8 h-8 text-success" />
            </div>
            <h3 className="text-lg font-semibold">Swap Complete!</h3>
            <p className="text-muted-foreground text-sm">
              {fromAmount} {fromToken?.symbol} → {toAmount} {toToken?.symbol}
            </p>
          </motion.div>
        ) : (
          <>
            {/* From */}
            <div className="bg-card rounded-2xl p-5 border border-border/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">From</span>
                {fromHolding && (
                  <button onClick={() => setFromAmount(fromHolding.total_qty.toString())}
                    className="text-xs text-accent font-medium">
                    Max: {fromHolding.total_qty.toFixed(4)}
                  </button>
                )}
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowFromPicker(true)}
                  className="flex items-center gap-2 bg-secondary rounded-xl px-3 py-2">
                  {fromToken && <TokenIcon symbol={fromToken.symbol} icon={fromToken.icon} color={fromToken.color} size="sm" />}
                  <span className="font-semibold">{fromToken?.symbol || 'Select'}</span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </button>
                <input
                  type="number"
                  value={fromAmount}
                  onChange={(e) => setFromAmount(e.target.value)}
                  placeholder="0.00"
                  className="flex-1 text-right text-2xl font-bold bg-transparent focus:outline-none"
                />
              </div>
            </div>

            {/* Swap button */}
            <div className="flex justify-center -my-2 relative z-10">
              <motion.button
                whileTap={{ scale: 0.9, rotate: 180 }}
                onClick={handleSwapDirection}
                className="w-12 h-12 rounded-full bg-accent text-accent-foreground flex items-center justify-center shadow-lg"
              >
                <ArrowDownUp className="w-5 h-5" />
              </motion.button>
            </div>

            {/* To */}
            <div className="bg-card rounded-2xl p-5 border border-border/50">
              <div className="flex items-center justify-between mb-3">
                <span className="text-sm text-muted-foreground">To (estimated)</span>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowToPicker(true)}
                  className="flex items-center gap-2 bg-secondary rounded-xl px-3 py-2">
                  {toToken && <TokenIcon symbol={toToken.symbol} icon={toToken.icon} color={toToken.color} size="sm" />}
                  <span className="font-semibold">{toToken?.symbol || 'Select'}</span>
                  <ChevronDown className="w-4 h-4 text-muted-foreground" />
                </button>
                <div className="flex-1 text-right text-2xl font-bold text-muted-foreground">
                  {toAmount}
                </div>
              </div>
            </div>

            {/* Rate info */}
            {fromToken && toToken && (
              <div className="bg-secondary/50 rounded-xl p-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Rate</span>
                  <span>1 {fromToken.symbol} = {rate} {toToken.symbol}</span>
                </div>
                <div className="flex justify-between mt-1">
                  <span className="text-muted-foreground">Fee</span>
                  <span className="text-success">0% (No fee)</span>
                </div>
              </div>
            )}

            <Button
              onClick={handleSwap}
              disabled={!fromAmount || parseFloat(fromAmount) <= 0 || isSwapping || !fromToken || !toToken}
              className="w-full h-14 rounded-2xl btn-accent text-base font-semibold"
            >
              {isSwapping ? <Loader2 className="w-5 h-5 animate-spin" /> : 'Swap'}
            </Button>
          </>
        )}
      </div>

      <TokenPicker show={showFromPicker} onClose={() => setShowFromPicker(false)}
        onSelect={setFromToken} exclude={toToken?.symbol} />
      <TokenPicker show={showToPicker} onClose={() => setShowToPicker(false)}
        onSelect={setToToken} exclude={fromToken?.symbol} />
      <SecondaryNav />
    </div>
  );
}
