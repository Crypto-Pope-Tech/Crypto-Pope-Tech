import { cn } from '@/lib/utils';

interface UserAvatarProps {
  initials: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
  color?: string;
}

const sizeClasses = {
  sm: 'w-8 h-8 text-xs',
  md: 'w-10 h-10 text-sm',
  lg: 'w-12 h-12 text-base',
  xl: 'w-16 h-16 text-lg',
};

export function UserAvatar({ initials, size = 'md', className, color }: UserAvatarProps) {
  // Generate a consistent color based on initials
  const colors = [
    'from-accent to-cyan-400',
    'from-violet-500 to-purple-400',
    'from-emerald-500 to-green-400',
    'from-orange-500 to-amber-400',
    'from-rose-500 to-pink-400',
    'from-blue-500 to-indigo-400',
  ];
  
  const colorIndex = initials.charCodeAt(0) % colors.length;
  const gradientColor = color || colors[colorIndex];
  
  return (
    <div
      className={cn(
        "rounded-full bg-gradient-to-br flex items-center justify-center font-semibold text-white shadow-sm",
        gradientColor,
        sizeClasses[size],
        className
      )}
      role="img"
      aria-label={`Avatar for ${initials}`}
    >
      {initials}
    </div>
  );
}
