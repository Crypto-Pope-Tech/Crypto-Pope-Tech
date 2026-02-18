import { cn } from '@/lib/utils';

interface VaultBadgeProps {
  children: React.ReactNode;
  variant?: 'default' | 'success' | 'warning' | 'danger' | 'accent';
  size?: 'sm' | 'md';
  className?: string;
}

const variantClasses = {
  default: 'bg-secondary text-secondary-foreground',
  success: 'bg-success/10 text-success',
  warning: 'bg-amber-500/10 text-amber-600',
  danger: 'bg-destructive/10 text-destructive',
  accent: 'bg-accent/10 text-accent',
};

const sizeClasses = {
  sm: 'text-[10px] px-2 py-0.5',
  md: 'text-xs px-2.5 py-1',
};

export function VaultBadge({ children, variant = 'default', size = 'sm', className }: VaultBadgeProps) {
  return (
    <span className={cn("inline-flex items-center font-medium rounded-full", variantClasses[variant], sizeClasses[size], className)}>
      {children}
    </span>
  );
}
