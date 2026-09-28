import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, AlertCircle, CheckCircle, Loader2, Wallet, Shield } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { CryptoIcon } from '@/components/CryptoIcon';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { PinInput } from '@/components/PinInput';
import { PinSetupModal } from '@/components/PinSetupModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { isValidCryptoAddress } from '@/lib/mobile';

interface WithdrawPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

interface TokenBalance {
  token: string;
  symbol: string;
  name: string;
  balance: number;
  price: number;
  color: string;
  icon: string;
}

const getTokenInfo = (token: string): { color: string; icon: string; name: string } => {
  const info: Record<string, { color: string; icon: string; name: string }> = {
    BTC: { color: '#F7931A', icon: '₿', name: 'Bitcoin' },
    ETH: { color: '#627EEA', icon: 'Ξ', name: 'Ethereum' },
    USDT: { color: '#26A17B', icon: '$', name: 'Tether' },
    USDC: { color: '#2775CA', icon: '$', name: 'USD Coin' },
    SOL: { color: '#9945FF', icon: '◎', name: 'Solana' },
    XRP: { color: '#23292F', icon: 'X', name: 'XRP' },
    BNB: { color: '#F3BA2F', icon: 'B', name: 'BNB' },
    ADA: { color: '#0033AD', icon: '₳', name: 'Cardano' },
    DOGE: { color: '#C2A633', icon: 'Ð', name: 'Dogecoin' },
    MATIC: { color: '#8247E5', icon: 'M', name: 'Polygon' },
  };
  return info[token] || { color: '#888888', icon: token.charAt(0), name: token };
};

export function WithdrawPage({ onToast }: WithdrawPageProps) {
  const navigate = useNavigate();
  const { user, session } = useAuth();
  const [tokens, setTokens] = useState<TokenBalance[]>([]);
  const [selectedToken, setSelectedToken] = useState<TokenBalance | null>(null);
  const [externalWallet, setExternalWallet] = useState('');
  const [amount, setAmount] = useState('');
  const [showTokenPicker, setShowTokenPicker] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [hasPin, setHasPin] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinError, setPinError] = useState<string>();
  
  useEffect(() => {
    loadBalances();
    checkPinStatus();
  }, [user]);

  const loadBalances = async () => {
    if (!user) {
      setIsLoading(false);
      return;
    }

    try {
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user.id)
        .single();

      if (wallet) {
        // Get positions aggregated by token
        const { data: holdings } = await supabase
          .from('wallet_token_holding')
          .select('*')
          .eq('wallet_id', wallet.id);

        // Get current prices
        const { data: prices } = await supabase
          .from('price_cache')
          .select('token, price_usd')
          .order('price_ts', { ascending: false });

        const priceMap = new Map(prices?.map(p => [p.token, p.price_usd]) || []);

        if (holdings && holdings.length > 0) {
          const tokenBalances: TokenBalance[] = holdings.map(h => {
            const info = getTokenInfo(h.token || '');
            return {
              token: h.token || '',
              symbol: h.token || '',
              name: info.name,
              balance: h.total_qty || 0,
              price: priceMap.get(h.token || '') || 0,
              color: info.color,
              icon: info.icon,
            };
          });
          setTokens(tokenBalances);
          if (tokenBalances.length > 0) {
            setSelectedToken(tokenBalances[0]);
          }
        }
      }
    } catch (error) {
      console.error('Failed to load balances:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const checkPinStatus = async () => {
    if (!user) return;
    const { data } = await supabase.functions.invoke('verify-transaction-pin', { body: { action: 'check' } });
    setHasPin(Boolean(data?.hasPin));
  };
  
  const getMaxAmount = () => {
    if (!selectedToken) return 0;
    return selectedToken.balance * selectedToken.price;
  };
  
  const fee = parseFloat(amount) * 0.01 || 0;
  const netAmount = (parseFloat(amount) || 0) - fee;
  const cryptoAmount = selectedToken && selectedToken.price > 0 
    ? (parseFloat(amount) || 0) / selectedToken.price 
    : 0;
  
  const handleWithdraw = async () => {
    if (!user || !session || !selectedToken) return;
    
    const usdAmount = parseFloat(amount);
    if (isNaN(usdAmount) || usdAmount <= 0) {
      onToast('Please enter a valid amount', 'error');
      return;
    }

    if (!externalWallet) {
      onToast('Please enter your wallet address', 'error');
      return;
    }
    if (!isValidCryptoAddress(externalWallet, selectedToken.symbol)) { onToast(`Enter a valid ${selectedToken.symbol} address`, 'error'); return; }
    if (!navigator.onLine) { onToast('Withdrawals are unavailable offline', 'error'); return; }

    if (usdAmount > getMaxAmount()) {
      onToast('Insufficient balance', 'error');
      return;
    }

    if (!hasPin) { setShowPinSetup(true); return; }
    setShowPin(true);
  };

  const submitWithdrawal = async (pin: string) => {
    if (!selectedToken) return;
    const usdAmount = parseFloat(amount);
    setIsProcessing(true);

    try {
      // Create withdrawal request via edge function
      const { data, error } = await supabase.functions.invoke('nowpayments-payout', {
        body: {
          amount: usdAmount,
          currency: selectedToken.symbol.toLowerCase(),
          address: externalWallet,
          pin,
        },
      });

      if (error) throw error;

      if (data.success) {
        setIsSuccess(true);
        onToast('Withdrawal request submitted!', 'success');
      } else {
        throw new Error(data.error || 'Withdrawal failed');
      }
    } catch (err) {
      console.error('Withdrawal error:', err);
      onToast(err instanceof Error ? err.message : 'Withdrawal failed', 'error');
    } finally {
      setIsProcessing(false);
      setShowPin(false);
    }
  };
  
  if (isSuccess) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center px-6">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mb-6"
        >
          <CheckCircle className="w-10 h-10 text-success" />
        </motion.div>
        
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="text-2xl font-bold text-center mb-2"
        >
          Withdrawal Initiated
        </motion.h1>
        
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.3 }}
          className="text-muted-foreground text-center mb-2"
        >
          {cryptoAmount.toFixed(6)} {selectedToken?.symbol}
        </motion.p>
        
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
          className="text-sm text-muted-foreground text-center mb-8"
        >
          Processing time: 10-60 minutes
        </motion.p>
        
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="w-full max-w-sm"
        >
          <Button
            onClick={() => navigate('/app')}
            className="w-full h-14 rounded-xl text-lg font-semibold btn-accent"
          >
            Done
          </Button>
        </motion.div>
      </div>
    );
  }
  
  return (
    <div className="min-h-screen bg-background pb-20">
      <TopBar title="Withdraw" showBack />
      
      <div className="px-4 py-4 space-y-5 max-w-lg mx-auto">
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
          </div>
        ) : tokens.length === 0 ? (
          <div className="text-center py-12">
            <Wallet className="w-12 h-12 mx-auto text-muted-foreground/50 mb-3" />
            <p className="text-muted-foreground">No tokens to withdraw</p>
            <p className="text-sm text-muted-foreground/70">Deposit some crypto first</p>
            <Button onClick={() => navigate('/app/deposit')} className="mt-4 btn-accent">
              Make a Deposit
            </Button>
          </div>
        ) : (
          <>
            {/* Token Selection */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">From</label>
              <button
                onClick={() => setShowTokenPicker(true)}
                className="w-full flex items-center justify-between p-4 rounded-xl bg-card border border-border/50"
              >
                {selectedToken && (
                  <div className="flex items-center gap-3">
                    <CryptoIcon symbol={selectedToken.symbol} />
                    <div className="text-left">
                      <p className="font-semibold">{selectedToken.symbol}</p>
                      <p className="text-sm text-muted-foreground">
                        Balance: {selectedToken.balance.toFixed(6)}
                      </p>
                    </div>
                  </div>
                )}
                <ChevronDown className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>
            
            {/* Amount Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-muted-foreground">Amount (USD)</label>
                <button
                  onClick={() => setAmount(getMaxAmount().toFixed(2))}
                  className="text-sm text-accent font-medium"
                >
                  Max: ${getMaxAmount().toFixed(2)}
                </button>
              </div>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-semibold text-muted-foreground">$</span>
                <Input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder="0.00"
                  className="h-14 pl-10 text-2xl font-semibold rounded-xl bg-secondary border-border/50"
                />
              </div>
              {selectedToken && amount && (
                <p className="text-sm text-muted-foreground">
                  ≈ {cryptoAmount.toFixed(6)} {selectedToken.symbol}
                </p>
              )}
            </div>

            {/* Wallet Address */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-muted-foreground">
                Destination Wallet Address
              </label>
              <Input
                type="text"
                value={externalWallet}
                onChange={(e) => setExternalWallet(e.target.value)}
                placeholder={`Enter your ${selectedToken?.symbol || 'crypto'} wallet address`}
                className="h-14 rounded-xl bg-secondary border-border/50"
              />
            </div>
            
            {/* Fee Breakdown */}
            {amount && parseFloat(amount) > 0 && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="p-4 rounded-xl bg-card border border-border/50 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Amount</span>
                  <span className="font-medium">${parseFloat(amount).toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Network Fee (1%)</span>
                  <span className="font-medium text-destructive">-${fee.toFixed(2)}</span>
                </div>
                <div className="border-t border-border pt-3 flex items-center justify-between">
                  <span className="font-semibold">You'll receive</span>
                  <div className="text-right">
                    <p className="font-bold text-lg">${netAmount.toFixed(2)}</p>
                    <p className="text-sm text-accent">
                      ≈ {(cryptoAmount * 0.99).toFixed(6)} {selectedToken?.symbol}
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
            
            {/* Warning */}
            <div className="flex items-start gap-3 p-4 rounded-xl bg-warning/5 border border-warning/10">
              <AlertCircle className="w-5 h-5 text-warning flex-shrink-0 mt-0.5" />
              <p className="text-sm text-warning">
                Double-check your wallet address. Crypto sent to the wrong address cannot be recovered.
              </p>
            </div>
            
            {/* Submit Button */}
            <Button
              onClick={handleWithdraw}
              disabled={
                isProcessing || 
                !amount || 
                parseFloat(amount) <= 0 || 
                parseFloat(amount) > getMaxAmount() ||
                !externalWallet
              }
              className="w-full h-14 rounded-xl text-lg font-semibold btn-accent"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-5 h-5 animate-spin mr-2" />
                  Processing...
                </>
              ) : (
                'Withdraw'
              )}
            </Button>
          </>
        )}
      </div>
      
      {/* Token Picker Modal */}
      <AnimatePresence>
        {showTokenPicker && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50"
              onClick={() => setShowTokenPicker(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-4 pb-nav max-h-[70vh] overflow-y-auto"
            >
              <h3 className="font-semibold text-lg mb-4">Select Token</h3>
              <div className="space-y-2">
                {tokens.map((token) => (
                  <button
                    key={token.token}
                    onClick={() => {
                      setSelectedToken(token);
                      setShowTokenPicker(false);
                    }}
                    className="w-full flex items-center justify-between p-3 rounded-xl hover:bg-secondary transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      <CryptoIcon symbol={token.symbol} />
                      <div className="text-left">
                        <p className="font-medium">{token.name}</p>
                        <p className="text-sm text-muted-foreground">{token.symbol}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-medium">{token.balance.toFixed(6)}</p>
                      <p className="text-sm text-muted-foreground">
                        ${(token.balance * token.price).toFixed(2)}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      <SecondaryNav />
      <PinSetupModal open={showPinSetup} onOpenChange={setShowPinSetup} onSuccess={() => { setHasPin(true); setShowPinSetup(false); setShowPin(true); }} />
      <Dialog open={showPin} onOpenChange={setShowPin}>
        <DialogContent className="sm:max-w-md"><DialogHeader><DialogTitle className="flex items-center gap-2"><Shield className="h-5 w-5" />Confirm withdrawal</DialogTitle></DialogHeader><PinInput onComplete={submitWithdrawal} onCancel={() => setShowPin(false)} title="Enter PIN" subtitle={`Confirm ${amount} USD in ${selectedToken?.symbol ?? 'crypto'}`} error={pinError} isLoading={isProcessing} /></DialogContent>
      </Dialog>
    </div>
  );
}
