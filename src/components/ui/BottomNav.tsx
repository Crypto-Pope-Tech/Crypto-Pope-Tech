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
        <div className="bg-card/95 backdrop-blur-xl border-t border-border/40">
          <div className="flex items-center justify-around h-16 px-1">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <motion.button
                  key={tab.id}
                  onClick={() => onTabChange(tab.id)}
                  whileTap={{ scale: 0.9 }}
                  className={cn(
                    "relative flex flex-col items-center justify-center py-1.5 px-4 rounded-xl transition-all duration-200",
                    isActive ? "text-primary" : "text-muted-foreground hover:text-foreground/70"
                  )}
                  aria-label={tab.label}
                  aria-current={isActive ? 'page' : undefined}
                >
                  {isActive && (
                    <motion.div
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-primary/10 rounded-xl"
                      transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    />
                  )}
                  <Icon
                    className={cn("w-5 h-5 relative z-10", isActive && "drop-shadow-[0_0_6px_hsl(158,100%,44%,0.4)]")}
                    strokeWidth={isActive ? 2.2 : 1.5}
                  />
                  <span className={cn("text-[10px] mt-0.5 relative z-10 transition-all", isActive ? "font-semibold" : "font-normal")}>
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
