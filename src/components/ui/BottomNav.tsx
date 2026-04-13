import { motion } from 'framer-motion';
import { Home, ArrowUpDown, Wallet, MessageCircle, User } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BottomNavProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
}

const tabs = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'trade', label: 'Trade', icon: ArrowUpDown },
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
        <div className="bg-card/95 backdrop-blur-xl rounded-2xl border border-border/30 shadow-lg">
          <div className="flex items-center justify-around py-2 px-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;

              return (
                <motion.button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-colors",
                    "focus:outline-none focus-visible:ring-2 focus-visible:ring-accent",
                    isActive ? "text-accent" : "text-muted-foreground"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute inset-0 bg-accent/10 rounded-xl"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  
                  <Icon
                    className={cn(
                      "w-5 h-5 relative z-10 transition-transform",
                      isActive && "scale-110"
                    )}
                    strokeWidth={isActive ? 2.5 : 2}
                  />
                  <span
                    className={cn(
                      "text-[10px] font-medium mt-0.5 relative z-10",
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
