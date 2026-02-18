import { cn } from '@/lib/utils';

export function VaultSkeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-lg", className)} role="status" aria-label="Loading..." />;
}

export function TokenRowSkeleton() {
  return (
    <div className="flex items-center gap-3 p-4 bg-card rounded-2xl">
      <VaultSkeleton className="w-10 h-10 rounded-full" />
      <div className="flex-1 space-y-2">
        <VaultSkeleton className="w-20 h-4" />
        <VaultSkeleton className="w-16 h-3" />
      </div>
      <div className="text-right space-y-2">
        <VaultSkeleton className="w-16 h-4 ml-auto" />
        <VaultSkeleton className="w-12 h-3 ml-auto" />
      </div>
    </div>
  );
}

export function PostSkeleton() {
  return (
    <div className="p-4 bg-card rounded-2xl space-y-3">
      <div className="flex items-center gap-3">
        <VaultSkeleton className="w-10 h-10 rounded-full" />
        <div className="space-y-2">
          <VaultSkeleton className="w-24 h-4" />
          <VaultSkeleton className="w-16 h-3" />
        </div>
      </div>
      <VaultSkeleton className="w-full h-4" />
      <VaultSkeleton className="w-4/5 h-4" />
    </div>
  );
}

export function PortfolioSkeleton() {
  return (
    <div className="p-6 bg-card rounded-3xl space-y-4">
      <VaultSkeleton className="w-24 h-4" />
      <VaultSkeleton className="w-40 h-10" />
      <VaultSkeleton className="w-20 h-4" />
      <VaultSkeleton className="w-full h-16 rounded-xl mt-4" />
    </div>
  );
}
