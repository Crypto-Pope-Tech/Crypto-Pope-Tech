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
    <nav className="fixed bottom-0 left-0 right-0 z-40" role="navigation" aria-label="Main navigation">
      <div className="mx-auto max-w-lg" style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom, 0px))' }}>
        <div className="bg-background/95 backdrop-blur-xl border-t border-border/40">
          <div className="flex items-center justify-around h-[72px] px-1 relative">
            {/* Active indicator line at top */}
            <motion.div
              className="absolute top-0 h-[2px] w-7 bg-primary rounded-b-sm"
              animate={{
                left: `${tabs.findIndex(t => t.id === activeTab) * 20 + 10}%`,
                x: '-50%',
              }}
              transition={{ type: 'spring', stiffness: 400, damping: 30 }}
            />
            
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <motion.button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative flex flex-col items-center justify-center py-1.5 px-4 transition-colors duration-200",
                    isActive ? "text-primary" : "text-muted-foreground"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  <Icon
                    className="w-[22px] h-[22px]"
                    strokeWidth={1.5}
                  />
                  <span className={cn(
                    "text-[10px] mt-1 tracking-wide transition-colors",
                    isActive ? "font-medium text-primary" : "font-normal"
                  )}>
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
