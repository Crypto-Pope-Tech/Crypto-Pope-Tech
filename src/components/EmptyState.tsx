import { motion } from 'framer-motion';
import { cn } from '@/lib/utils';

type IllustrationType = 'wallet' | 'earn' | 'transactions' | 'feed' | 'generic';

interface EmptyStateProps {
  type?: IllustrationType;
  title: string;
  description?: string;
  children?: React.ReactNode;
  className?: string;
}

function WalletIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="15" y="30" width="90" height="65" rx="12" className="fill-secondary stroke-border" strokeWidth="2"/>
      <rect x="15" y="30" width="90" height="20" rx="12" className="fill-accent/20"/>
      <rect x="70" y="52" width="35" height="22" rx="6" className="fill-card stroke-border" strokeWidth="1.5"/>
      <circle cx="82" cy="63" r="5" className="fill-accent/60"/>
      <path d="M40 25L60 15L80 25" className="stroke-accent" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="30" cy="105" r="4" className="fill-accent/20"/>
      <circle cx="95" cy="105" r="3" className="fill-primary/20"/>
    </svg>
  );
}

function EarnIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M20 90L40 60L55 70L75 35L100 45" className="stroke-accent" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <path d="M20 90L40 60L55 70L75 35L100 45V90H20Z" className="fill-accent/10"/>
      <circle cx="40" cy="60" r="4" className="fill-accent"/>
      <circle cx="55" cy="70" r="4" className="fill-accent"/>
      <circle cx="75" cy="35" r="5" className="fill-accent"/>
      <circle cx="100" cy="45" r="4" className="fill-accent"/>
      <path d="M90 25L100 20L105 30" className="stroke-warning" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      <line x1="20" y1="90" x2="100" y2="90" className="stroke-border" strokeWidth="1.5"/>
    </svg>
  );
}

function TransactionsIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="25" y="20" width="70" height="85" rx="10" className="fill-secondary stroke-border" strokeWidth="2"/>
      <rect x="35" y="35" width="50" height="6" rx="3" className="fill-accent/30"/>
      <rect x="35" y="48" width="35" height="4" rx="2" className="fill-muted-foreground/20"/>
      <rect x="35" y="60" width="50" height="6" rx="3" className="fill-accent/20"/>
      <rect x="35" y="73" width="40" height="4" rx="2" className="fill-muted-foreground/20"/>
      <rect x="35" y="85" width="50" height="6" rx="3" className="fill-accent/15"/>
      <circle cx="90" cy="25" r="15" className="fill-success/20 stroke-success/40" strokeWidth="1.5"/>
      <path d="M85 25L88 28L95 22" className="stroke-success" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  );
}

function FeedIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="25" width="80" height="30" rx="8" className="fill-secondary stroke-border" strokeWidth="1.5"/>
      <circle cx="35" cy="40" r="8" className="fill-accent/30"/>
      <rect x="50" y="34" width="40" height="4" rx="2" className="fill-muted-foreground/30"/>
      <rect x="50" y="42" width="30" height="3" rx="1.5" className="fill-muted-foreground/15"/>
      <rect x="20" y="65" width="80" height="30" rx="8" className="fill-secondary stroke-border" strokeWidth="1.5"/>
      <circle cx="35" cy="80" r="8" className="fill-primary/30"/>
      <rect x="50" y="74" width="35" height="4" rx="2" className="fill-muted-foreground/30"/>
      <rect x="50" y="82" width="25" height="3" rx="1.5" className="fill-muted-foreground/15"/>
    </svg>
  );
}

function GenericIllustration() {
  return (
    <svg width="120" height="120" viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="55" r="30" className="fill-secondary stroke-border" strokeWidth="2"/>
      <path d="M50 55L57 62L72 48" className="stroke-accent" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>
      <circle cx="25" cy="90" r="5" className="fill-accent/15"/>
      <circle cx="95" cy="85" r="7" className="fill-primary/15"/>
      <circle cx="90" cy="30" r="4" className="fill-warning/20"/>
    </svg>
  );
}

const illustrations: Record<IllustrationType, () => JSX.Element> = {
  wallet: WalletIllustration,
  earn: EarnIllustration,
  transactions: TransactionsIllustration,
  feed: FeedIllustration,
  generic: GenericIllustration,
};

export function EmptyState({ type = 'generic', title, description, children, className }: EmptyStateProps) {
  const Illustration = illustrations[type];
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={cn("flex flex-col items-center justify-center py-12 px-6 text-center", className)}
    >
      <motion.div
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ type: 'spring', delay: 0.1 }}
        className="mb-5 opacity-80"
      >
        <Illustration />
      </motion.div>
      <h3 className="text-lg font-semibold mb-1.5">{title}</h3>
      {description && (
        <p className="text-sm text-muted-foreground max-w-[260px]">{description}</p>
      )}
      {children && <div className="mt-5">{children}</div>}
    </motion.div>
  );
}
