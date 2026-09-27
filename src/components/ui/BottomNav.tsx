import { motion } from 'framer-motion';
import { Home, Wallet, MessageCircle, Grid2X2, Gift } from 'lucide-react';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/mobile';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'earn', label: 'Earn', icon: Gift },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'feed', label: 'Feed', icon: MessageCircle },
  { id: 'more', label: 'More', icon: Grid2X2 },
];

export function BottomNav({ activeTab, onTabChange }: BottomNavProps) {
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-40 pb-safe"
      role="navigation"
      aria-label="Main navigation"
    >
      <div 
        className="mx-auto max-w-lg px-3"
        style={{ paddingBottom: 'max(0.5rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="rounded-[24px] border border-border/70 bg-background/95 shadow-elevated backdrop-blur-2xl">
          <div className="grid grid-cols-5 gap-1 px-2 py-2.5">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;

              return (
                <motion.button
                  key={tab.id}
                   onClick={() => { haptic(); onTabChange(tab.id); }}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative flex min-h-[58px] flex-col items-center justify-center rounded-[18px] px-2 transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive ? "bg-foreground text-background shadow-button" : "text-muted-foreground hover:bg-secondary/60 hover:text-foreground"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && <motion.div layoutId="nav-dot" className="absolute top-1.5 h-1 w-5 rounded-full bg-background" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                  
                  <Icon
                    className={cn(
                      "relative z-10 h-[22px] w-[22px] transition-transform",
                      isActive && "translate-y-0.5 scale-105"
                    )}
                    strokeWidth={isActive ? 2.35 : 1.9}
                  />
                  <span
                    className={cn(
                      "relative z-10 mt-1 text-[10.5px] font-semibold leading-none",
                      isActive && "font-semibold"
                    )}
                  >
                    {tab.label}
                  </span>
                </motion.button>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
