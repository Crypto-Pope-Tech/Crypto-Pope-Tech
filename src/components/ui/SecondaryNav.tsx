import { motion } from 'framer-motion';
import { Home, Gift, Users, ArrowLeftRight, HelpCircle } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { cn } from '@/lib/utils';

const navItems = [
  { path: '/app', label: 'Home', icon: Home },
  { path: '/app/earn', label: 'Earn', icon: Gift },
  { path: '/app/copy-trading', label: 'Copy', icon: Users },
  { path: '/app/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { path: '/app/support', label: 'Support', icon: HelpCircle },
];

export function SecondaryNav() {
  const location = useLocation();
  
  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 pb-safe"
      role="navigation"
      aria-label="Secondary navigation"
    >
      <div className="mx-auto max-w-lg px-3 pb-1">
        <div className="bg-card/95 backdrop-blur-xl rounded-2xl border border-border/30 shadow-lg">
          <div className="flex items-center justify-around py-2 px-1">
            {navItems.map((item) => {
              const isActive = location.pathname === item.path;
              const Icon = item.icon;

              return (
                <Link key={item.path} to={item.path}>
                  <motion.div
                    whileTap={{ scale: 0.9 }}
                    className={cn(
                      "relative flex flex-col items-center justify-center py-1.5 px-3 rounded-xl transition-colors",
                      isActive ? "text-accent" : "text-muted-foreground"
                    )}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="secondary-nav-indicator"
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
                      {item.label}
                    </span>
                  </motion.div>
                </Link>
              );
            })}
          </div>
        </div>
      </div>
    </nav>
  );
}
