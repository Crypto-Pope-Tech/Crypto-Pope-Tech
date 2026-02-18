import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TokenIcon } from '@/components/ui/TokenIcon';
import type { Token } from '@/lib/supabaseApi';

interface QuickBuyModalProps {
  isOpen: boolean;
  onClose: () => void;
  tokens: Token[];
  onConfirm: (tokenId: string, amount: number) => Promise<void>;
}

const presetAmounts = [5, 10, 25, 50, 100, 250];

export function QuickBuyModal({ isOpen, onClose, tokens, onConfirm }: QuickBuyModalProps) {
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [selectedAmount, setSelectedAmount] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  
  const handleConfirm = async () => {
    if (!selectedToken || !selectedAmount) return;
    
    setIsLoading(true);
    try {
      await onConfirm(selectedToken.id, selectedAmount);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        setSelectedToken(null);
        setSelectedAmount(null);
        onClose();
      }, 1500);
    } catch (error) {
      console.error('Trade failed:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleClose = () => {
    if (!isLoading) {
      setSelectedToken(null);
      setSelectedAmount(null);
      onClose();
    }
  };
  
  const cryptoAmount = selectedToken && selectedAmount 
    ? (selectedAmount / selectedToken.price).toFixed(6)
    : '0';
  
  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
            onClick={handleClose}
          />
          
          <motion.div
            initial={{ opacity: 0, y: 100, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 100, scale: 0.95 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-3xl p-6 pb-safe max-h-[85vh] overflow-y-auto"
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold">Quick Buy</h2>
              <button
                onClick={handleClose}
                disabled={isLoading}
                className="p-2 rounded-full hover:bg-secondary transition-colors"
                aria-label="Close"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {isSuccess ? (
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className="flex flex-col items-center justify-center py-12"
              >
                <div className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mb-4">
                  <Check className="w-10 h-10 text-success" />
                </div>
                <h3 className="text-lg font-semibold">Purchase Complete!</h3>
                <p className="text-muted-foreground">
                  Bought {cryptoAmount} {selectedToken?.symbol}
                </p>
              </motion.div>
            ) : (
              <>
                {/* Token Selection */}
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Select Asset</h3>
                  <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-2">
                    {tokens.slice(0, 5).map((token) => (
                      <button
                        key={token.id}
                        onClick={() => setSelectedToken(token)}
                        className={`flex items-center gap-2 px-4 py-3 rounded-xl border-2 transition-all whitespace-nowrap ${
                          selectedToken?.id === token.id
                            ? 'border-accent bg-accent/10'
                            : 'border-border hover:border-accent/50'
                        }`}
                      >
                        <TokenIcon symbol={token.symbol} icon={token.icon} color={token.color} size="sm" />
                        <span className="font-medium">{token.symbol}</span>
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Amount Selection */}
                <div className="mb-6">
                  <h3 className="text-sm font-medium text-muted-foreground mb-3">Select Amount</h3>
                  <div className="grid grid-cols-3 gap-2">
                    {presetAmounts.map((amount) => (
                      <button
                        key={amount}
                        onClick={() => setSelectedAmount(amount)}
                        className={`py-3 rounded-xl border-2 font-semibold transition-all ${
                          selectedAmount === amount
                            ? 'border-accent bg-accent/10 text-accent'
                            : 'border-border hover:border-accent/50'
                        }`}
                      >
                        ${amount}
                      </button>
                    ))}
                  </div>
                </div>
                
                {/* Summary */}
                {selectedToken && selectedAmount && (
                  <div className="bg-secondary/50 rounded-2xl p-4 mb-6">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">You'll receive</span>
                      <span className="font-semibold">
                        ~{cryptoAmount} {selectedToken.symbol}
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-2">
                      <span className="text-muted-foreground">Price</span>
                      <span className="text-sm">
                        ${selectedToken.price.toLocaleString()} per {selectedToken.symbol}
                      </span>
                    </div>
                  </div>
                )}
                
                {/* Confirm Button */}
                <Button
                  onClick={handleConfirm}
                  disabled={!selectedToken || !selectedAmount || isLoading}
                  className="w-full h-14 rounded-2xl text-lg font-semibold bg-gradient-to-r from-accent to-cyan-400 hover:from-accent/90 hover:to-cyan-400/90 shadow-accent"
                >
                  {isLoading ? (
                    <Loader2 className="w-5 h-5 animate-spin" />
                  ) : (
                    `Buy ${selectedToken?.symbol || 'Crypto'}`
                  )}
                </Button>
              </>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
