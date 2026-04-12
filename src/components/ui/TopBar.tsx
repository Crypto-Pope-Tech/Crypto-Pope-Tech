import { Bell, ChevronLeft } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';

interface TopBarProps {
  title?: string;
  showLogo?: boolean;
  showNotifications?: boolean;
  showBack?: boolean;
  className?: string;
  rightContent?: React.ReactNode;
}

export function TopBar({
  title,
  showLogo = false,
  showNotifications = false,
  showBack = false,
  className,
  rightContent,
}: TopBarProps) {
  const navigate = useNavigate();
  
  return (
    <header 
      className={cn(
        "sticky top-0 z-40 bg-background/90 backdrop-blur-xl border-b border-border/30 pt-safe",
        className
      )}
    >
      <div className="flex items-center justify-between px-5 h-14 max-w-lg mx-auto">
        <div className="flex items-center gap-2.5">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="p-1.5 -ml-1.5 rounded-lg hover:bg-secondary/60 transition-colors"
              aria-label="Go back"
            >
              <ChevronLeft className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
            </button>
          )}
          {showLogo && (
            <div className="flex items-center gap-2">
              <CPLogo size={28} />
              <span className="font-display font-semibold text-sm tracking-tight">Crypto Pope</span>
            </div>
          )}
          {title && !showLogo && (
            <h1 className="font-display font-semibold text-base tracking-tight">{title}</h1>
          )}
        </div>
        
        <div className="flex items-center gap-1">
          {rightContent}
          {showNotifications && (
            <Link
              to="/app/notifications"
              className="relative p-2 rounded-lg hover:bg-secondary/60 transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5 text-muted-foreground" strokeWidth={1.5} />
              <span className="absolute top-1.5 right-1.5 w-[7px] h-[7px] rounded-full bg-destructive" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}

export function CPLogo({ size = 36 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <defs>
        <linearGradient id="logo-gold" x1="0" y1="0" x2="36" y2="36">
          <stop offset="0%" stopColor="hsl(43, 90%, 60%)" />
          <stop offset="100%" stopColor="hsl(36, 85%, 45%)" />
        </linearGradient>
      </defs>
      <path
        d="M18 2L32 10V26L18 34L4 26V10L18 2Z"
        fill="url(#logo-gold)"
        opacity="0.15"
      />
      <path
        d="M18 6L28 12V24L18 30L8 24V12L18 6Z"
        stroke="url(#logo-gold)"
        strokeWidth="1"
        fill="none"
      />
      <text
        x="18"
        y="20"
        textAnchor="middle"
        dominantBaseline="middle"
        fill="url(#logo-gold)"
        fontFamily="Space Grotesk, sans-serif"
        fontSize="9"
        fontWeight="700"
        letterSpacing="0.5"
      >
        CP
      </text>
    </svg>
  );
}
