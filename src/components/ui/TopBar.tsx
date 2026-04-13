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
        "sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border/30 pt-safe",
        className
      )}
    >
      <div className="flex items-center justify-between px-4 py-3 max-w-lg mx-auto">
        <div className="flex items-center gap-3">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 rounded-xl hover:bg-secondary transition-colors"
              aria-label="Go back"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}
          {showLogo && (
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-foreground flex items-center justify-center">
                <span className="text-background font-bold text-base">CP</span>
              </div>
              <span className="font-bold text-lg tracking-tight">Crypto Pope</span>
            </div>
          )}
          {title && !showLogo && (
            <h1 className="font-semibold text-lg">{title}</h1>
          )}
        </div>
        
        <div className="flex items-center gap-2">
          {rightContent}
          {showNotifications && (
            <Link
              to="/app/notifications"
              className="relative p-2 rounded-xl hover:bg-secondary transition-colors"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {/* Notification badge */}
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-accent" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
