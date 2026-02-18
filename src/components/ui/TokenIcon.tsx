import { cn } from '@/lib/utils';

interface TokenIconProps {
  symbol: string;
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-sm',
  md: 'w-10 h-10 text-base',
  lg: 'w-14 h-14 text-xl',
};

export function TokenIcon({ symbol, icon, color, size = 'md', className }: TokenIconProps) {
  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center font-bold shadow-sm",
        sizeClasses[size],
        className
      )}
      style={{ 
        backgroundColor: `${color}20`,
        color: color,
      }}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {icon}
    </div>
  );
}
