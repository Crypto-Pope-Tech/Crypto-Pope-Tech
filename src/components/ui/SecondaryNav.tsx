import { motion } from 'framer-motion';
import { useState } from 'react';
import { Home, Gift, Users, ArrowLeftRight, Grid2X2 } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { haptic } from '@/lib/mobile';
import { MoreDrawer } from '@/components/MoreDrawer';

const navItems = [
  { path: '/app', label: 'Home', icon: Home },
  { path: '/app/earn', label: 'Earn', icon: Gift },
  { path: '/app/copy-trading', label: 'Copy', icon: Users },
  { path: '/app/transfer', label: 'Transfer', icon: ArrowLeftRight },
  { path: 'more', label: 'More', icon: Grid2X2 },
];

export function SecondaryNav() {
  const location = useLocation();
  const navigate = useNavigate();
  const [moreOpen, setMoreOpen] = useState(false);
  const navigateMore = (page: string) => {
    const destinations: Record<string, string> = {
      home: '/app', earn: '/app/earn', 'copy-trading': '/app/copy-trading', transfer: '/app/transfer',
      wallet: '/app/wallet', feed: '/app/feed', trade: '/app/trade', profile: '/app/account',
      assistant: '/app/assistant', withdraw: '/app/withdraw', deposit: '/app/deposit',
      transactions: '/app/transactions', support: '/app/support', settings: '/app/settings',
      'price-alerts': '/app/price-alerts', notifications: '/app/notifications', swap: '/app/swap',
      'trading-bot': '/app/trading-bot', referrals: '/app/referrals', kyc: '/app/kyc',
    };
    navigate(destinations[page] ?? '/app');
  };
  
  return (
    <>
      <nav className="fixed inset-x-0 bottom-0 z-50 pb-safe" role="navigation" aria-label="Main navigation">
        <div className="mx-auto max-w-lg px-3 pb-1">
          <div className="rounded-[24px] border border-border/70 bg-background/95 shadow-elevated backdrop-blur-2xl">
            <div className="grid grid-cols-5 gap-1 px-2 py-2.5">
              {navItems.map((item) => {
                const isMore = item.path === 'more';
                const isActive = !isMore && (item.path === '/app' ? location.pathname === '/app' : location.pathname.startsWith(item.path));
                const Icon = item.icon;
                const content = (
                  <>
                    {isActive && <motion.div layoutId="app-nav-dot" className="absolute top-1.5 h-1 w-5 rounded-full bg-background" transition={{ type: 'spring', stiffness: 500, damping: 36 }} />}
                    <Icon className={cn('relative z-10 h-[22px] w-[22px] transition-transform', isActive && 'translate-y-0.5 scale-105')} strokeWidth={isActive ? 2.35 : 1.9} />
                    <span className="relative z-10 mt-1 text-[10.5px] font-semibold leading-none">{item.label}</span>
                  </>
                );
                const className = cn(
                  'relative flex min-h-[58px] w-full flex-col items-center justify-center rounded-[18px] px-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                  isActive ? 'bg-foreground text-background shadow-button' : 'text-muted-foreground hover:bg-secondary/60 hover:text-foreground',
                );

                return isMore ? (
                  <motion.button key={item.path} type="button" onClick={() => { haptic(); setMoreOpen(true); }} whileTap={{ scale: 0.94 }} className={className} aria-label="More" aria-haspopup="dialog">
                    {content}
                  </motion.button>
                ) : (
                  <Link key={item.path} to={item.path} onClick={() => haptic()} className={className} aria-label={item.label} aria-current={isActive ? 'page' : undefined}>
                    {content}
                  </Link>
                );
              })}
            </div>
          </div>
        </div>
      </nav>
      <MoreDrawer open={moreOpen} onOpenChange={setMoreOpen} onNavigate={navigateMore} />
    </>
  );
}
