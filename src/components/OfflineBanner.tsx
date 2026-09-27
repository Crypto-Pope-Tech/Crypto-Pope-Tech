import { WifiOff } from 'lucide-react';
import { useNetworkStatus } from '@/hooks/useNetworkStatus';

export function OfflineBanner() {
  const isOnline = useNetworkStatus();
  if (isOnline) return null;
  return <div className="fixed inset-x-0 top-0 z-[80] flex min-h-10 items-center justify-center gap-2 bg-warning px-4 text-xs font-semibold text-warning-foreground"><WifiOff className="h-4 w-4" />Offline mode — showing saved information. Money actions are unavailable.</div>;
}