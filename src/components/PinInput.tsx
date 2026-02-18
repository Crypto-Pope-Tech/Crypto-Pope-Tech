import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, Delete, Check, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';

interface PinInputProps {
  onComplete: (pin: string) => void;
  onCancel?: () => void;
  title?: string;
  subtitle?: string;
  error?: string;
  isLoading?: boolean;
  attemptsRemaining?: number;
}

export function PinInput({
  onComplete,
  onCancel,
  title = 'Enter PIN',
  subtitle = 'Enter your 6-digit security PIN',
  error,
  isLoading = false,
  attemptsRemaining
}: PinInputProps) {
  const [pin, setPin] = useState<string>('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (pin.length === 6) {
      onComplete(pin);
    }
  }, [pin, onComplete]);

  const handleKeyPress = (digit: string) => {
    if (isLoading || pin.length >= 6) return;
    setPin(prev => prev + digit);
  };

  const handleDelete = () => {
    if (isLoading) return;
    setPin(prev => prev.slice(0, -1));
  };

  const handleClear = () => {
    if (isLoading) return;
    setPin('');
  };

  const keypadButtons = [
    '1', '2', '3',
    '4', '5', '6',
    '7', '8', '9',
    '', '0', 'delete'
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center p-6 max-w-sm mx-auto"
    >
      {/* Header */}
      <div className="flex items-center gap-2 mb-2">
        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
          <Lock className="w-6 h-6 text-primary" />
        </div>
      </div>
      <h2 className="text-xl font-semibold text-foreground mb-1">{title}</h2>
      <p className="text-sm text-muted-foreground text-center mb-6">{subtitle}</p>

      {/* PIN Dots */}
      <div className="flex gap-3 mb-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <motion.div
            key={i}
            initial={false}
            animate={{
              scale: pin.length === i ? 1.2 : 1,
              backgroundColor: pin.length > i ? 'hsl(var(--primary))' : 'hsl(var(--muted))'
            }}
            className={cn(
              "w-4 h-4 rounded-full transition-colors",
              error && pin.length > i && "bg-destructive"
            )}
          />
        ))}
      </div>

      {/* Error Message */}
      <AnimatePresence>
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 text-destructive text-sm mb-4"
          >
            <X className="w-4 h-4" />
            <span>{error}</span>
            {attemptsRemaining !== undefined && attemptsRemaining > 0 && (
              <span className="text-muted-foreground">
                ({attemptsRemaining} attempts left)
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Hidden Input for keyboard support */}
      <input
        ref={inputRef}
        type="password"
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={6}
        value={pin}
        onChange={(e) => setPin(e.target.value.replace(/\D/g, '').slice(0, 6))}
        className="sr-only"
        autoFocus
      />

      {/* Keypad */}
      <div className="grid grid-cols-3 gap-3 w-full max-w-[280px]">
        {keypadButtons.map((btn, i) => {
          if (btn === '') {
            return <div key={i} />;
          }
          if (btn === 'delete') {
            return (
              <Button
                key={i}
                variant="ghost"
                size="lg"
                onClick={handleDelete}
                disabled={isLoading || pin.length === 0}
                className="h-14 text-lg font-semibold rounded-xl"
              >
                <Delete className="w-6 h-6" />
              </Button>
            );
          }
          return (
            <Button
              key={i}
              variant="outline"
              size="lg"
              onClick={() => handleKeyPress(btn)}
              disabled={isLoading}
              className="h-14 text-xl font-semibold rounded-xl hover:bg-primary/10 active:scale-95 transition-transform"
            >
              {btn}
            </Button>
          );
        })}
      </div>

      {/* Actions */}
      <div className="flex gap-4 mt-6">
        {onCancel && (
          <Button variant="ghost" onClick={onCancel} disabled={isLoading}>
            Cancel
          </Button>
        )}
        <Button variant="ghost" onClick={handleClear} disabled={isLoading || pin.length === 0}>
          Clear
        </Button>
      </div>

      {/* Loading indicator */}
      {isLoading && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="absolute inset-0 bg-background/80 flex items-center justify-center rounded-lg"
        >
          <div className="flex items-center gap-2 text-primary">
            <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
            <span>Verifying...</span>
          </div>
        </motion.div>
      )}
    </motion.div>
  );
}
