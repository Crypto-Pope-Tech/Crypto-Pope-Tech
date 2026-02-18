import { motion } from 'framer-motion';
import { Zap } from 'lucide-react';

interface QuickBuyFABProps {
  onClick: () => void;
}

export function QuickBuyFAB({ onClick }: QuickBuyFABProps) {
  return (
    <motion.button
      initial={{ scale: 0, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      whileHover={{ scale: 1.08, y: -2 }}
      whileTap={{ scale: 0.95 }}
      onClick={onClick}
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-40 w-14 h-14 rounded-2xl flex items-center justify-center focus:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 btn-accent animate-glow-pulse"
      aria-label="Quick Buy"
    >
      <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-accent via-accent to-cyan-500 opacity-100" />
      <div className="absolute inset-[1px] rounded-[14px] bg-gradient-to-br from-accent to-cyan-500 opacity-100" />
      <Zap className="w-6 h-6 text-white relative z-10 fill-white/20" />
    </motion.button>
  );
}
