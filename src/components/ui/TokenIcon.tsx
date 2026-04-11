import { cn } from '@/lib/utils';

interface TokenIconProps {
  symbol: string;
  icon: string;
  color: string;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-14 h-14 text-lg',
};

// Known crypto brand colors for better icon gradients
const brandGradients: Record<string, string> = {
  btc: 'from-amber-500 to-orange-600',
  eth: 'from-indigo-400 to-purple-600',
  usdt: 'from-emerald-400 to-teal-600',
  bnb: 'from-yellow-400 to-amber-500',
  sol: 'from-violet-500 to-fuchsia-500',
  xrp: 'from-slate-400 to-slate-600',
  ada: 'from-blue-500 to-indigo-600',
  doge: 'from-yellow-400 to-yellow-600',
  dot: 'from-pink-500 to-rose-600',
  matic: 'from-purple-500 to-indigo-600',
};

export function TokenIcon({ symbol, icon, color, size = 'md', className }: TokenIconProps) {
  const gradientClass = brandGradients[symbol.toLowerCase()];
  
  return (
    <div
      className={cn(
        "rounded-xl flex items-center justify-center font-bold flex-shrink-0",
        gradientClass ? `bg-gradient-to-br ${gradientClass}` : '',
        sizeClasses[size],
        className
      )}
      style={gradientClass ? { color: '#fff' } : { 
        backgroundColor: `${color}18`,
        color: color,
      }}
      role="img"
      aria-label={`${symbol} icon`}
    >
      {icon}
    </div>
  );
}
