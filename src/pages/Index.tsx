import { lazy, Suspense, useState, useCallback } from 'react';
import { BottomNav } from '@/components/ui/BottomNav';
import { ToastContainer, type ToastType } from '@/components/Toast';
import { HomePage } from '@/pages/HomePage';
import { TradePage } from '@/pages/TradePage';
import { WalletPage } from '@/pages/WalletPage';
import { FeedPage } from '@/pages/FeedPage';
import { ProfilePage } from '@/pages/ProfilePage';
import { MoreDrawer } from '@/components/MoreDrawer';

const EarnPage = lazy(() => import('@/pages/EarnPage').then(m => ({ default: m.EarnPage })));

interface IndexProps {
  onNavigateGlobal?: (page: string) => void;
}

const Index = ({ onNavigateGlobal }: IndexProps) => {
  const [activeTab, setActiveTab] = useState('home');
  const [walletTokenId, setWalletTokenId] = useState<string | undefined>();
  const [toasts, setToasts] = useState<Array<{ id: string; message: string; type?: ToastType }>>([]);
  const [moreOpen, setMoreOpen] = useState(false);

  const showToast = useCallback((message: string, type?: ToastType) => {
    const id = Date.now().toString();
    setToasts(prev => [...prev, { id, message, type }]);
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts(prev => prev.filter(t => t.id !== id));
  }, []);

  const handleNavigate = useCallback((tab: string, data?: any) => {
    // Check for global navigation
    if (['assistant', 'withdraw', 'transactions', 'support'].includes(tab)) {
      onNavigateGlobal?.(tab);
      return;
    }
    
    if (tab === 'wallet' && data?.tokenId) {
      setWalletTokenId(data.tokenId);
    }
    setActiveTab(tab);
  }, [onNavigateGlobal]);

  const handleBottomTab = useCallback((tab: string) => {
    if (tab === 'more') { setMoreOpen(true); return; }
    setActiveTab(tab);
  }, []);

  const handleMoreNavigate = useCallback((page: string) => {
    if (page === 'profile') { setActiveTab('profile'); return; }
    if (page === 'earn') { setActiveTab('earn'); return; }
    onNavigateGlobal?.(page);
  }, [onNavigateGlobal]);

  const renderPage = () => {
    switch (activeTab) {
      case 'home':
        return <HomePage onNavigate={handleNavigate} onToast={showToast} />;
      case 'trade':
        return <TradePage onToast={showToast} />;
      case 'earn':
        return <Suspense fallback={<div className="flex min-h-[50vh] items-center justify-center text-muted-foreground">Loading Earn…</div>}><EarnPage onToast={showToast} /></Suspense>;
      case 'wallet':
        return <WalletPage initialTokenId={walletTokenId} onToast={showToast} />;
      case 'feed':
        return <FeedPage onToast={showToast} />;
      case 'profile':
        return <ProfilePage onNavigate={handleNavigate} onToast={showToast} />;
      default:
        return <HomePage onNavigate={handleNavigate} onToast={showToast} />;
    }
  };

  return (
    <div className="min-h-dvh bg-background flex flex-col">
      <main className="flex-1 overflow-y-auto pb-nav">
        {renderPage()}
      </main>
      <BottomNav activeTab={activeTab} onTabChange={handleBottomTab} />
      <MoreDrawer open={moreOpen} onOpenChange={setMoreOpen} onNavigate={handleMoreNavigate} />
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

export default Index;
