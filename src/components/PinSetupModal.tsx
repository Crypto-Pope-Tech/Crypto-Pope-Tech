import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { PinInput } from './PinInput';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';
import { Shield, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';

interface PinSetupModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

type Step = 'intro' | 'enter' | 'confirm' | 'success';

export function PinSetupModal({ open, onOpenChange, onSuccess }: PinSetupModalProps) {
  const [step, setStep] = useState<Step>('intro');
  const [pin, setPin] = useState('');
  const [error, setError] = useState<string>();
  const [isLoading, setIsLoading] = useState(false);
  const { toast } = useToast();

  const handlePinEnter = (enteredPin: string) => {
    setPin(enteredPin);
    setError(undefined);
    setStep('confirm');
  };

  const handlePinConfirm = async (confirmedPin: string) => {
    if (confirmedPin !== pin) {
      setError('PINs do not match. Please try again.');
      setPin('');
      setStep('enter');
      return;
    }

    setIsLoading(true);
    setError(undefined);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Not authenticated');
      }

      const response = await supabase.functions.invoke('verify-transaction-pin', {
        body: { action: 'setup', pin: confirmedPin },
        headers: { Authorization: `Bearer ${session.access_token}` }
      });

      if (response.error) {
        throw response.error;
      }

      const data = response.data;
      if (data.error) {
        throw new Error(data.error);
      }

      setStep('success');
      toast({
        title: 'PIN Set Successfully',
        description: 'Your transaction PIN has been configured.',
      });
      
      setTimeout(() => {
        onOpenChange(false);
        onSuccess?.();
        setStep('intro');
        setPin('');
      }, 2000);

    } catch (err) {
      console.error('Error setting PIN:', err);
      setError(err instanceof Error ? err.message : 'Failed to set PIN');
      setPin('');
      setStep('enter');
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = () => {
    setStep('intro');
    setPin('');
    setError(undefined);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-primary" />
            {step === 'intro' && 'Set Up Security PIN'}
            {step === 'enter' && 'Create Your PIN'}
            {step === 'confirm' && 'Confirm Your PIN'}
            {step === 'success' && 'PIN Created'}
          </DialogTitle>
          <DialogDescription>
            {step === 'intro' && 'Protect your transactions with a 6-digit PIN'}
            {step === 'enter' && 'Choose a secure 6-digit PIN'}
            {step === 'confirm' && 'Enter your PIN again to confirm'}
            {step === 'success' && 'Your account is now protected'}
          </DialogDescription>
        </DialogHeader>

        <AnimatePresence mode="wait">
          {step === 'intro' && (
            <motion.div
              key="intro"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="py-6"
            >
              <div className="space-y-4 mb-6">
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-primary text-sm font-bold">1</span>
                  </div>
                  <div>
                    <p className="font-medium">Secure Transactions</p>
                    <p className="text-sm text-muted-foreground">PIN required for withdrawals and large transfers</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-primary text-sm font-bold">2</span>
                  </div>
                  <div>
                    <p className="font-medium">Brute Force Protection</p>
                    <p className="text-sm text-muted-foreground">Account locks after 5 failed attempts</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                    <span className="text-primary text-sm font-bold">3</span>
                  </div>
                  <div>
                    <p className="font-medium">Encrypted Storage</p>
                    <p className="text-sm text-muted-foreground">Your PIN is securely hashed and never stored in plain text</p>
                  </div>
                </div>
              </div>
              <Button onClick={() => setStep('enter')} className="w-full">
                Set Up PIN
              </Button>
            </motion.div>
          )}

          {step === 'enter' && (
            <motion.div
              key="enter"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <PinInput
                onComplete={handlePinEnter}
                onCancel={handleCancel}
                title="Create PIN"
                subtitle="Enter a 6-digit PIN you'll remember"
                error={error}
              />
            </motion.div>
          )}

          {step === 'confirm' && (
            <motion.div
              key="confirm"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
            >
              <PinInput
                onComplete={handlePinConfirm}
                onCancel={handleCancel}
                title="Confirm PIN"
                subtitle="Re-enter your PIN to confirm"
                error={error}
                isLoading={isLoading}
              />
            </motion.div>
          )}

          {step === 'success' && (
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center py-8"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring', delay: 0.2 }}
                className="w-20 h-20 rounded-full bg-success/10 flex items-center justify-center mb-4"
              >
                <Check className="w-10 h-10 text-success" />
              </motion.div>
              <h3 className="text-lg font-semibold text-foreground">PIN Set Successfully!</h3>
              <p className="text-sm text-muted-foreground text-center mt-2">
                Your transactions are now protected
              </p>
            </motion.div>
          )}
        </AnimatePresence>
      </DialogContent>
    </Dialog>
  );
}
