import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PinInput } from '@/components/PinInput';
import { PinSetupModal } from '@/components/PinSetupModal';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';
import { QRCodeSVG } from 'qrcode.react';
import { ArrowUpRight, ArrowDownLeft, Copy, Check, Wallet, X, Shield, AlertTriangle } from 'lucide-react';
import { fetchTokens, type Token } from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

interface TransferPageProps {
  onToast?: (message: string, type?: 'success' | 'error') => void;
}

export function TransferPage({ onToast }: TransferPageProps) {
  const { user } = useAuth();
  const { toast } = useToast();
  const [walletAddress, setWalletAddress] = useState('');
  const [activeTab, setActiveTab] = useState<'send' | 'receive'>('receive');
  const [tokens, setTokens] = useState<Token[]>([]);
  const [selectedToken, setSelectedToken] = useState<Token | null>(null);
  const [recipientAddress, setRecipientAddress] = useState('');
  const [amount, setAmount] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showTokenPicker, setShowTokenPicker] = useState(false);
  
  // PIN verification state
  const [hasPin, setHasPin] = useState(false);
  const [showPinVerify, setShowPinVerify] = useState(false);
  const [showPinSetup, setShowPinSetup] = useState(false);
  const [pinError, setPinError] = useState<string>();
  const [isVerifyingPin, setIsVerifyingPin] = useState(false);

  useEffect(() => {
    loadWalletAddress();
    loadTokens();
    checkPinStatus();
  }, [user]);

  const checkPinStatus = async () => {
    if (!user) return;
    
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await supabase.functions.invoke('verify-transaction-pin', {
        body: { action: 'check' },
        headers: { Authorization: `Bearer ${session.access_token}` }
      });

      if (response.data && !response.data.error) {
        setHasPin(response.data.hasPin);
      }
    } catch (error) {
      console.error('Error checking PIN status:', error);
    }
  };

  const loadWalletAddress = async () => {
    if (!user) return;
    
    const { data } = await supabase
      .from('wallets')
      .select('wallet_address')
      .eq('user_id', user.id)
      .single();
    
    if (data?.wallet_address) {
      setWalletAddress(data.wallet_address);
    }
  };

  const loadTokens = async () => {
    const data = await fetchTokens();
    setTokens(data);
    if (data.length > 0) setSelectedToken(data[0]);
  };

  const copyAddress = async () => {
    await navigator.clipboard.writeText(walletAddress);
    setCopied(true);
    toast({ title: 'Address copied!' });
    setTimeout(() => setCopied(false), 2000);
  };

  const validateAddress = (address: string): boolean => {
    // Basic Ethereum address validation
    return /^0x[a-fA-F0-9]{40}$/.test(address);
  };

  const initiateTransfer = () => {
    if (!validateAddress(recipientAddress)) {
      toast({ 
        title: 'Invalid Address', 
        description: 'Please enter a valid wallet address',
        variant: 'destructive'
      });
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast({ 
        title: 'Invalid Amount', 
        description: 'Please enter a valid amount',
        variant: 'destructive'
      });
      return;
    }

    // Check if PIN is required (for transfers > $100 worth)
    if (numAmount > 100) {
      if (!hasPin) {
        setShowPinSetup(true);
        return;
      }
      setShowPinVerify(true);
    } else {
      executeTransfer();
    }
  };

  const handlePinVerify = async (pin: string) => {
    setIsVerifyingPin(true);
    setPinError(undefined);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const response = await supabase.functions.invoke('verify-transaction-pin', {
        body: { action: 'verify', pin },
        headers: { Authorization: `Bearer ${session.access_token}` }
      });

      if (response.data?.error) {
        setPinError(response.data.error);
        return;
      }

      if (response.data?.verified) {
        setShowPinVerify(false);
        executeTransfer();
      }
    } catch (error) {
      setPinError('Verification failed');
    } finally {
      setIsVerifyingPin(false);
    }
  };

  const executeTransfer = async () => {
    if (!user || !selectedToken || !recipientAddress || !amount) return;
    
    setIsProcessing(true);
    try {
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user.id)
        .single();
      
      if (!wallet) throw new Error('Wallet not found');

      // Check balance before sending
      const { data: holding } = await supabase
        .from('wallet_token_holding')
        .select('total_qty')
        .eq('wallet_id', wallet.id)
        .eq('token', selectedToken.symbol)
        .single();

      const available = holding?.total_qty || 0;
      const sendAmount = parseFloat(amount);

      if (available < sendAmount) {
        toast({ 
          title: 'Insufficient Balance', 
          description: `You only have ${available.toFixed(6)} ${selectedToken.symbol} available`,
          variant: 'destructive'
        });
        setIsProcessing(false);
        return;
      }

      // Check if recipient is an internal user (Crypto Pope wallet)
      const { data: recipientWallet } = await supabase
        .from('wallets')
        .select('id, user_id')
        .eq('wallet_address', recipientAddress)
        .single();

      if (recipientWallet) {
        // Internal transfer: debit sender, credit receiver
        // Debit sender position
        await supabase.from('transactions').insert({
          wallet_id: wallet.id,
          type: 'send',
          token: selectedToken.symbol,
          amount: sendAmount,
          status: 'completed',
          metadata: { recipient: recipientAddress, internal: true },
          created_by: user.id,
        });

        // Credit receiver
        await supabase.from('transactions').insert({
          wallet_id: recipientWallet.id,
          type: 'receive',
          token: selectedToken.symbol,
          amount: sendAmount,
          status: 'completed',
          metadata: { sender: wallet.id, internal: true },
          created_by: user.id,
        });

        // Create position for receiver
        await supabase.from('positions').insert({
          wallet_id: recipientWallet.id,
          token: selectedToken.symbol,
          qty: sendAmount,
          lot_reference: `transfer-${Date.now()}`,
        });

        // Deduct from sender positions (reduce qty)
        const { data: senderPositions } = await supabase
          .from('positions')
          .select('id, qty')
          .eq('wallet_id', wallet.id)
          .eq('token', selectedToken.symbol)
          .order('acquired_at', { ascending: true });

        let remaining = sendAmount;
        for (const pos of (senderPositions || [])) {
          if (remaining <= 0) break;
          if (pos.qty <= remaining) {
            await supabase.from('positions').delete().eq('id', pos.id);
            remaining -= pos.qty;
          } else {
            await supabase.from('positions').update({ qty: pos.qty - remaining }).eq('id', pos.id);
            remaining = 0;
          }
        }

        toast({ 
          title: 'Transfer Successful', 
          description: `Sent ${amount} ${selectedToken.symbol} to internal wallet` 
        });
      } else {
        // External transfer via NowPayments payout
        const { data: payoutData, error: payoutError } = await supabase.functions.invoke('nowpayments-payout', {
          body: {
            amount: sendAmount,
            currency: selectedToken.symbol.toLowerCase(),
            address: recipientAddress,
          },
        });

        if (payoutError) throw payoutError;
        if (payoutData?.error) throw new Error(payoutData.error);

        toast({ 
          title: 'Transfer Submitted', 
          description: `Withdrawal of ${amount} ${selectedToken.symbol} is pending approval` 
        });
      }

      setAmount('');
      setRecipientAddress('');
    } catch (error) {
      toast({ 
        title: 'Transfer Failed', 
        description: error instanceof Error ? error.message : 'Please try again',
        variant: 'destructive'
      });
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="min-h-screen pb-24 bg-background">
      <TopBar title="Transfer" showBack />
      
      <div className="px-4 py-4 space-y-6 max-w-lg mx-auto">
        {/* Tabs */}
        <div className="flex p-1 bg-secondary rounded-xl">
          {(['receive', 'send'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={cn(
                "flex-1 flex items-center justify-center gap-2 py-3 rounded-lg font-medium transition-colors",
                activeTab === tab
                  ? "bg-accent text-accent-foreground"
                  : "text-muted-foreground"
              )}
            >
              {tab === 'receive' ? (
                <ArrowDownLeft className="w-4 h-4" />
              ) : (
                <ArrowUpRight className="w-4 h-4" />
              )}
              {tab === 'receive' ? 'Receive' : 'Send'}
            </button>
          ))}
        </div>

        {activeTab === 'receive' ? (
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {/* QR Code */}
            <div className="card-elevated p-6 flex flex-col items-center">
              <div className="w-48 h-48 bg-white rounded-2xl p-4 mb-4 flex items-center justify-center">
                {walletAddress ? (
                  <QRCodeSVG 
                    value={walletAddress}
                    size={176}
                    level="M"
                    bgColor="white"
                    fgColor="black"
                  />
                ) : (
                  <div className="w-full h-full bg-muted animate-pulse rounded" />
                )}
              </div>
              <p className="text-sm text-muted-foreground mb-2">Your Wallet Address</p>
              <div className="flex items-center gap-2 bg-secondary px-4 py-2 rounded-lg">
                <code className="text-xs text-foreground font-mono">
                  {walletAddress ? `${walletAddress.slice(0, 10)}...${walletAddress.slice(-8)}` : 'Loading...'}
                </code>
                <button onClick={copyAddress} className="p-1 hover:bg-muted rounded" disabled={!walletAddress}>
                  {copied ? (
                    <Check className="w-4 h-4 text-success" />
                  ) : (
                    <Copy className="w-4 h-4 text-muted-foreground" />
                  )}
                </button>
              </div>
            </div>

            <div className="bg-accent/10 rounded-xl p-4 border border-accent/20">
              <p className="text-sm text-accent font-medium">
                💡 Share this address or QR code to receive crypto from other wallets
              </p>
            </div>
          </motion.div>
        ) : (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="space-y-4"
          >
            {/* Security Notice */}
            {!hasPin && (
              <div className="bg-warning/10 rounded-xl p-4 border border-warning/20 flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-medium text-warning">Set up Transaction PIN</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    Protect large transfers with a 6-digit PIN
                  </p>
                  <Button 
                    size="sm" 
                    variant="outline" 
                    className="mt-2"
                    onClick={() => setShowPinSetup(true)}
                  >
                    <Shield className="w-4 h-4 mr-1" />
                    Set Up PIN
                  </Button>
                </div>
              </div>
            )}

            {/* Token Selector */}
            <div>
              <Label className="mb-2 block">Token</Label>
              <button
                onClick={() => setShowTokenPicker(true)}
                className="w-full p-4 bg-secondary rounded-xl flex items-center justify-between hover:bg-secondary/80 transition-colors"
              >
                <div className="flex items-center gap-3">
                  {selectedToken && (
                    <>
                      <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                        <span className="text-lg">{selectedToken.icon}</span>
                      </div>
                      <div className="text-left">
                        <p className="font-medium">{selectedToken.symbol}</p>
                        <p className="text-sm text-muted-foreground">{selectedToken.name}</p>
                      </div>
                    </>
                  )}
                </div>
                <Wallet className="w-5 h-5 text-muted-foreground" />
              </button>
            </div>

            {/* Recipient Address */}
            <div>
              <Label className="mb-2 block">Recipient Address</Label>
              <Input
                type="text"
                value={recipientAddress}
                onChange={(e) => setRecipientAddress(e.target.value)}
                className="h-12"
                placeholder="0x..."
              />
              {recipientAddress && !validateAddress(recipientAddress) && (
                <p className="text-xs text-destructive mt-1">Invalid wallet address format</p>
              )}
            </div>

            {/* Amount */}
            <div>
              <Label className="mb-2 block">Amount</Label>
              <Input
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="h-12"
                placeholder="0.00"
              />
              {parseFloat(amount) > 100 && hasPin && (
                <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
                  <Shield className="w-3 h-3" />
                  PIN verification required for this amount
                </p>
              )}
            </div>

            {/* Send Button */}
            <Button
              onClick={initiateTransfer}
              disabled={isProcessing || !recipientAddress || !amount || !validateAddress(recipientAddress)}
              className="w-full h-12"
            >
              {isProcessing ? 'Processing...' : 'Send'}
            </Button>
          </motion.div>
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
              className="fixed inset-0 bg-background/80 backdrop-blur-sm z-50"
              onClick={() => setShowTokenPicker(false)}
            />
            <motion.div
              initial={{ opacity: 0, y: 100 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 100 }}
              className="fixed bottom-0 left-0 right-0 z-50 bg-card rounded-t-2xl p-6 pb-nav max-h-[70vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold">Select Token</h3>
                <button onClick={() => setShowTokenPicker(false)}>
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-2">
                {tokens.map((token) => (
                  <button
                    key={token.symbol}
                    onClick={() => {
                      setSelectedToken(token);
                      setShowTokenPicker(false);
                    }}
                    className={cn(
                      "w-full p-3 rounded-xl flex items-center gap-3 transition-colors",
                      selectedToken?.symbol === token.symbol
                        ? "bg-accent/20"
                        : "hover:bg-secondary"
                    )}
                  >
                    <span className="text-2xl">{token.icon}</span>
                    <div className="text-left">
                      <p className="font-medium">{token.symbol}</p>
                      <p className="text-sm text-muted-foreground">{token.name}</p>
                    </div>
                  </button>
                ))}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* PIN Setup Modal */}
      <PinSetupModal 
        open={showPinSetup} 
        onOpenChange={setShowPinSetup}
        onSuccess={() => {
          setHasPin(true);
          checkPinStatus();
        }}
      />

      {/* PIN Verify Dialog */}
      <Dialog open={showPinVerify} onOpenChange={setShowPinVerify}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Shield className="w-5 h-5 text-primary" />
              Verify Transaction
            </DialogTitle>
          </DialogHeader>
          <PinInput
            onComplete={handlePinVerify}
            onCancel={() => setShowPinVerify(false)}
            title="Enter PIN"
            subtitle={`Confirm transfer of ${amount} ${selectedToken?.symbol}`}
            error={pinError}
            isLoading={isVerifyingPin}
          />
        </DialogContent>
      </Dialog>

      <SecondaryNav />
    </div>
  );
}
