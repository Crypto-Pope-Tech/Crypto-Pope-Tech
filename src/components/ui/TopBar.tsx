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
        "sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-border/50 pt-safe",
        className
      )}
    >
      <div className="flex items-center justify-between px-4 h-14 max-w-lg mx-auto">
        <div className="flex items-center gap-2.5">
          {showBack && (
            <button
              onClick={() => navigate(-1)}
              className="p-1.5 -ml-1.5 rounded-lg hover:bg-secondary/60 transition-colors"
              aria-label="Go back"
            >
              <ChevronLeft className="w-5 h-5 text-muted-foreground" />
            </button>
          )}
          {showLogo && (
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-md bg-primary flex items-center justify-center">
                <span className="text-primary-foreground font-semibold text-xs">CP</span>
              </div>
              <span className="font-semibold text-base tracking-tight">Crypto Pope</span>
            </div>
          )}
          {title && !showLogo && (
            <h1 className="font-medium text-base">{title}</h1>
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
              <Bell className="w-[18px] h-[18px] text-muted-foreground" strokeWidth={1.5} />
              <span className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full bg-primary" />
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
