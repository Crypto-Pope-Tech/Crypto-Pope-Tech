import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  CreditCard, Building2, Check, Loader2, Copy, 
  Bitcoin, Coins, QrCode, Clock, RefreshCw 
} from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

interface DepositPageProps {
  onToast?: (message: string, type: 'success' | 'error') => void;
}

const amounts = [50, 100, 250, 500, 1000];

const cryptoCurrencies = [
  { id: 'btc', name: 'Bitcoin', symbol: 'BTC', icon: Bitcoin, color: 'text-orange-500' },
  { id: 'eth', name: 'Ethereum', symbol: 'ETH', icon: Coins, color: 'text-blue-500' },
  { id: 'usdt', name: 'Tether', symbol: 'USDT', icon: Coins, color: 'text-green-500' },
  { id: 'usdc', name: 'USD Coin', symbol: 'USDC', icon: Coins, color: 'text-blue-400' },
  { id: 'ltc', name: 'Litecoin', symbol: 'LTC', icon: Coins, color: 'text-gray-400' },
];

interface PaymentDetails {
  payment_id: string;
  pay_address: string;
  pay_amount: number;
  pay_currency: string;
  price_amount: number;
  price_currency: string;
  order_id: string;
  payment_status: string;
  valid_until?: string;
  transaction_id?: string;
}

export function DepositPage({ onToast }: DepositPageProps) {
  const { user, session } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<'method' | 'amount' | 'crypto' | 'payment' | 'processing' | 'success'>('method');
  const [amount, setAmount] = useState<number>(100);
  const [customAmount, setCustomAmount] = useState('');
  const [method, setMethod] = useState<'crypto' | 'card' | 'bank' | null>(null);
  const [selectedCrypto, setSelectedCrypto] = useState<string>('btc');
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentDetails, setPaymentDetails] = useState<PaymentDetails | null>(null);
  const [copied, setCopied] = useState(false);
  const [pollInterval, setPollInterval] = useState<NodeJS.Timeout | null>(null);

  const selectedAmount = customAmount ? parseFloat(customAmount) : amount;

  // Cleanup polling on unmount
  useEffect(() => {
    return () => {
      if (pollInterval) clearInterval(pollInterval);
    };
  }, [pollInterval]);

  const handleCreatePayment = async () => {
    if (!user || !session || selectedAmount <= 0) return;
    
    setIsProcessing(true);
    setStep('processing');

    try {
      const { data, error } = await supabase.functions.invoke('nowpayments-create-payment', {
        body: {
          amount: selectedAmount,
          currency: 'usd',
          pay_currency: selectedCrypto,
          order_description: `Crypto Pope Deposit - $${selectedAmount}`,
        },
      });

      if (error) throw error;

      if (data.success && data.payment) {
        setPaymentDetails(data.payment);
        setStep('payment');
        
        // Start polling for payment status
        const interval = setInterval(() => checkPaymentStatus(data.payment.payment_id), 10000);
        setPollInterval(interval);
      } else {
        throw new Error(data.error || 'Failed to create payment');
      }
    } catch (err) {
      console.error('Payment creation error:', err);
      onToast?.(err instanceof Error ? err.message : 'Failed to create payment', 'error');
      setStep('crypto');
    } finally {
      setIsProcessing(false);
    }
  };

  const checkPaymentStatus = async (paymentId: string) => {
    try {
      const response = await fetch(
        `https://wtpfzaahkimvohpvyhrh.supabase.co/functions/v1/nowpayments-payment-status?payment_id=${paymentId}`,
        {
          headers: {
            'Authorization': `Bearer ${session?.access_token}`,
            'apikey': 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Ind0cGZ6YWFoa2ltdm9ocHZ5aHJoIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njc3NTQzNDEsImV4cCI6MjA4MzMzMDM0MX0.aNBNIHMfX7NBtkn0u9TNhuninJnpwZPflLwRW1REayc',
            'Content-Type': 'application/json',
          },
        }
      );

      const result = await response.json();

      if (result.success && result.status === 'finished') {
        if (pollInterval) clearInterval(pollInterval);
        setStep('success');
        onToast?.('Payment received! Your balance has been updated.', 'success');
      } else if (result.status === 'failed' || result.status === 'expired') {
        if (pollInterval) clearInterval(pollInterval);
        onToast?.('Payment failed or expired', 'error');
        setStep('crypto');
      }
    } catch (err) {
      console.error('Status check error:', err);
    }
  };

  const handleCopyAddress = () => {
    if (paymentDetails?.pay_address) {
      navigator.clipboard.writeText(paymentDetails.pay_address);
      setCopied(true);
      onToast?.('Address copied!', 'success');
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleFiatDeposit = async () => {
    if (!user || !method || selectedAmount <= 0) return;
    
    setStep('processing');
    setIsProcessing(true);

    try {
      const { data, error } = await supabase.functions.invoke('process-deposit', {
        body: {
          amount: selectedAmount,
          method,
          currency: 'USD',
        },
      });

      if (error) throw error;

      setStep('success');
      onToast?.(`Deposited $${data.net_amount.toFixed(2)} successfully!`, 'success');
    } catch (err) {
      console.error('Deposit error:', err);
      onToast?.('Deposit failed. Please try again.', 'error');
      setStep('amount');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen bg-background pb-20">
      <TopBar title="Deposit Funds" showBack />

      <div className="px-4 py-4 max-w-lg mx-auto">
        <AnimatePresence mode="wait">
          {/* Step 1: Choose Method */}
          {step === 'method' && (
            <motion.div
              key="method"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold">How would you like to deposit?</h2>
                <p className="text-muted-foreground mt-1">Choose a deposit method</p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => {
                    setMethod('crypto');
                    setStep('amount');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-border bg-card hover:border-accent/50 flex items-center gap-4 transition-all"
                >
                  <div className="w-12 h-12 rounded-full bg-accent/10 flex items-center justify-center">
                    <Bitcoin className="w-6 h-6 text-accent" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium">Cryptocurrency</p>
                    <p className="text-sm text-muted-foreground">BTC, ETH, USDT & more • Instant</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setMethod('card');
                    setStep('amount');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-border bg-card hover:border-accent/50 flex items-center gap-4 transition-all"
                >
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                    <CreditCard className="w-6 h-6 text-foreground" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium">Credit/Debit Card</p>
                    <p className="text-sm text-muted-foreground">Visa, Mastercard • 2.9% fee</p>
                  </div>
                </button>

                <button
                  onClick={() => {
                    setMethod('bank');
                    setStep('amount');
                  }}
                  className="w-full p-4 rounded-xl border-2 border-border bg-card hover:border-accent/50 flex items-center gap-4 transition-all"
                >
                  <div className="w-12 h-12 rounded-full bg-secondary flex items-center justify-center">
                    <Building2 className="w-6 h-6 text-foreground" />
                  </div>
                  <div className="flex-1 text-left">
                    <p className="font-medium">Bank Transfer</p>
                    <p className="text-sm text-muted-foreground">1-3 days • 1% fee</p>
                  </div>
                </button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Amount */}
          {step === 'amount' && (
            <motion.div
              key="amount"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold">How much?</h2>
                <p className="text-muted-foreground mt-1">Enter the amount in USD</p>
              </div>

              <div className="grid grid-cols-3 gap-2">
                {amounts.map((amt) => (
                  <button
                    key={amt}
                    onClick={() => {
                      setAmount(amt);
                      setCustomAmount('');
                    }}
                    className={cn(
                      "py-3 px-4 rounded-xl border-2 font-medium transition-all",
                      amount === amt && !customAmount
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-border bg-card hover:border-accent/50"
                    )}
                  >
                    ${amt}
                  </button>
                ))}
              </div>

              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl font-medium text-muted-foreground">$</span>
                <input
                  type="number"
                  value={customAmount}
                  onChange={(e) => setCustomAmount(e.target.value)}
                  placeholder="Custom amount"
                  className="w-full h-14 pl-10 pr-4 rounded-xl bg-secondary border border-border text-xl font-medium focus:outline-none focus:ring-2 focus:ring-accent/50"
                />
              </div>

              <Button
                onClick={() => method === 'crypto' ? setStep('crypto') : handleFiatDeposit()}
                disabled={selectedAmount <= 0}
                className="w-full h-14 btn-accent text-base font-medium"
              >
                {method === 'crypto' ? 'Choose Cryptocurrency' : `Deposit $${selectedAmount}`}
              </Button>

              <button 
                onClick={() => setStep('method')} 
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Back to methods
              </button>
            </motion.div>
          )}

          {/* Step 3: Select Crypto */}
          {step === 'crypto' && (
            <motion.div
              key="crypto"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="space-y-4"
            >
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold">Select Cryptocurrency</h2>
                <p className="text-muted-foreground mt-1">Choose how you want to pay ${selectedAmount}</p>
              </div>

              <div className="space-y-2">
                {cryptoCurrencies.map((crypto) => {
                  const Icon = crypto.icon;
                  return (
                    <button
                      key={crypto.id}
                      onClick={() => setSelectedCrypto(crypto.id)}
                      className={cn(
                        "w-full p-4 rounded-xl border-2 flex items-center gap-4 transition-all",
                        selectedCrypto === crypto.id
                          ? "border-accent bg-accent/10"
                          : "border-border bg-card hover:border-accent/50"
                      )}
                    >
                      <div className={cn("w-10 h-10 rounded-full bg-secondary flex items-center justify-center", crypto.color)}>
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-medium">{crypto.name}</p>
                        <p className="text-sm text-muted-foreground">{crypto.symbol}</p>
                      </div>
                      {selectedCrypto === crypto.id && (
                        <Check className="w-5 h-5 text-accent" />
                      )}
                    </button>
                  );
                })}
              </div>

              <Button
                onClick={handleCreatePayment}
                disabled={isProcessing}
                className="w-full h-14 btn-accent text-base font-medium"
              >
                {isProcessing ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin mr-2" />
                    Creating Payment...
                  </>
                ) : (
                  'Generate Payment Address'
                )}
              </Button>

              <button 
                onClick={() => setStep('amount')} 
                className="w-full text-center text-sm text-muted-foreground hover:text-foreground"
              >
                ← Back to amount
              </button>
            </motion.div>
          )}

          {/* Step 4: Payment Details */}
          {step === 'payment' && paymentDetails && (
            <motion.div
              key="payment"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="space-y-4"
            >
              <div className="text-center mb-4">
                <h2 className="text-xl font-semibold">Send Payment</h2>
                <p className="text-muted-foreground mt-1">
                  Send exactly {paymentDetails.pay_amount} {paymentDetails.pay_currency.toUpperCase()}
                </p>
              </div>

              {/* QR Code */}
              <div className="bg-white p-6 rounded-2xl flex items-center justify-center">
                <QRCodeSVG
                  value={paymentDetails.pay_address}
                  size={180}
                  level="H"
                  includeMargin
                />
              </div>

              {/* Payment Details */}
              <div className="bg-card rounded-2xl p-4 border border-border/50 space-y-4">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">Send to Address</p>
                  <div className="flex items-center gap-2">
                    <p className="flex-1 font-mono text-sm break-all">{paymentDetails.pay_address}</p>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleCopyAddress}
                      className="flex-shrink-0"
                    >
                      {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </Button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Amount</p>
                    <p className="font-semibold">{paymentDetails.pay_amount} {paymentDetails.pay_currency.toUpperCase()}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">USD Value</p>
                    <p className="font-semibold">${paymentDetails.price_amount}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2 text-warning bg-warning/10 rounded-xl p-3">
                  <Clock className="w-4 h-4" />
                  <p className="text-sm">Waiting for payment confirmation...</p>
                </div>
              </div>

              <Button
                variant="outline"
                onClick={() => paymentDetails.payment_id && checkPaymentStatus(paymentDetails.payment_id)}
                className="w-full h-12"
              >
                <RefreshCw className="w-4 h-4 mr-2" />
                Check Payment Status
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                Order ID: {paymentDetails.order_id}
              </p>
            </motion.div>
          )}

          {/* Processing */}
          {step === 'processing' && (
            <motion.div
              key="processing"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-12 space-y-6"
            >
              <div className="w-20 h-20 mx-auto rounded-full bg-accent/10 flex items-center justify-center">
                <Loader2 className="w-10 h-10 text-accent animate-spin" />
              </div>
              <div>
                <h2 className="text-xl font-semibold">Processing...</h2>
                <p className="text-muted-foreground mt-1">Please wait while we set up your payment</p>
              </div>
            </motion.div>
          )}

          {/* Success */}
          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="text-center py-8 space-y-6"
            >
              <motion.div 
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="w-20 h-20 mx-auto rounded-full bg-success/10 flex items-center justify-center"
              >
                <Check className="w-10 h-10 text-success" />
              </motion.div>
              
              <div>
                <h2 className="text-2xl font-semibold">Deposit Successful!</h2>
                <p className="text-muted-foreground mt-1">Your funds have been added to your wallet</p>
              </div>

              <Button
                onClick={() => navigate('/')}
                className="w-full max-w-xs h-12 btn-accent"
              >
                Back to Home
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <SecondaryNav />
    </div>
  );
}
