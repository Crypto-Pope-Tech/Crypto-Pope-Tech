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
      className="fixed bottom-0 left-0 right-0 z-40"
      role="navigation"
      aria-label="Main navigation"
    >
      <div 
        className="mx-auto max-w-lg"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))' }}
      >
        <div className="bg-background/95 backdrop-blur-md border-t border-border/50">
          <div className="flex items-center justify-around h-14 px-2">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;

              return (
                <motion.button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  whileTap={{ scale: 0.92 }}
                  className={cn(
                    "relative flex flex-col items-center justify-center py-1 px-3 rounded-lg transition-colors",
                    "focus:outline-none focus-visible:ring-1 focus-visible:ring-primary/40",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute -top-[1px] left-3 right-3 h-[2px] bg-primary rounded-full"
                      transition={{ type: 'spring', stiffness: 500, damping: 35 }}
                    />
                  )}
                  
                  <Icon
                    className="w-[20px] h-[20px] relative z-10"
                    strokeWidth={isActive ? 2 : 1.5}
                  />
                  <span
                    className={cn(
                      "text-[10px] mt-0.5 relative z-10",
                      isActive ? "font-medium" : "font-normal"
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
