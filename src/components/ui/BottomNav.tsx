import { motion } from 'framer-motion';
import { Home, ArrowUpDown, Wallet, MessageCircle, User, Gift } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'earn', label: 'Earn', icon: Gift },
  { id: 'wallet', label: 'Wallet', icon: Wallet },
  { id: 'feed', label: 'Feed', icon: MessageCircle },
  { id: 'profile', label: 'Profile', icon: User },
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
        <div className="rounded-[28px] border border-border/60 bg-card/88 shadow-elevated backdrop-blur-2xl">
          <div className="flex items-center justify-around px-1.5 py-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;

              return (
                <motion.button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative flex min-w-[58px] flex-col items-center justify-center rounded-2xl px-2 py-1.5 transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                    isActive ? "text-background" : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute inset-1 rounded-2xl bg-foreground shadow-button"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  
                  <Icon
                    className={cn(
                      "relative z-10 h-[21px] w-[21px] transition-transform",
                      isActive && "scale-105"
                    )}
                    strokeWidth={isActive ? 2.2 : 1.8}
                  />
                  <span
                    className={cn(
                      "relative z-10 mt-0.5 text-[10px] font-semibold leading-none",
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
