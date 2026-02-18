import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  User, 
  Copy, 
  ChevronRight, 
  LogOut,
  Clock,
  Gift,
  CheckCircle,
  AlertCircle,
  Bot,
  ArrowDownToLine,
  History,
  HelpCircle,
  Settings,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { PullToRefresh } from '@/components/PullToRefresh';
import { UserAvatar } from '@/components/UserAvatar';
import { VaultBadge } from '@/components/VaultBadge';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  fetchTokens, 
  fetchUserWallet,
  fetchWalletHoldings,
  type Token,
  type WalletHolding,
  type Profile,
} from '@/lib/supabaseApi';

interface ProfilePageProps {
  onNavigate: (tab: string) => void;
  onToast: (message: string, type?: 'success' | 'error') => void;
}

export function ProfilePage({ onNavigate, onToast }: ProfilePageProps) {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [holdings, setHoldings] = useState<WalletHolding[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  
  const loadData = useCallback(async () => {
    if (!user) return;
    
    try {
      // Fetch profile
      const { data: profileData } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      
      if (profileData) {
        setProfile(profileData as Profile);
      }
      
      // Fetch wallet and holdings
      const wallet = await fetchUserWallet(user.id);
      if (wallet) {
        const [holdingsData, tokensData] = await Promise.all([
          fetchWalletHoldings(wallet.id),
          fetchTokens(),
        ]);
        setHoldings(holdingsData);
        setTokens(tokensData);
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleRefresh = useCallback(async () => {
    await loadData();
    onToast('Profile updated!', 'success');
  }, [loadData, onToast]);
  
  const handleCopyReferral = () => {
    const referralCode = user?.id.substring(0, 8).toUpperCase() || 'CPOPE';
    navigator.clipboard.writeText(referralCode);
    onToast('Referral code copied!', 'success');
  };
  
  const handleLogout = async () => {
    try {
      await signOut();
      localStorage.removeItem('cryptopope_onboarded');
      navigate('/auth/login');
      onToast('Logged out successfully', 'success');
    } catch (error) {
      onToast('Failed to log out', 'error');
    }
  };
  
  const accountAgeDays = profile 
    ? Math.floor((Date.now() - new Date(profile.created_at).getTime()) / 86400000)
    : 0;
  
  const holdingSummary = holdings.map(holding => {
    const token = tokens.find(t => t.symbol.toLowerCase() === holding.token.toLowerCase());
    return {
      symbol: token?.symbol || holding.token,
      daysHeld: holding.days_held,
    };
  }).filter(s => s.daysHeld > 0);
  
  const referralCode = user?.id.substring(0, 8).toUpperCase() || 'CPOPE';
  
  if (isLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopBar title="Profile" />
        <div className="flex items-center justify-center h-64">
          <div className="w-8 h-8 border-2 border-accent border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    );
  }
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar title="Profile" />
      
      <div className="px-4 py-4 space-y-4 max-w-lg mx-auto pb-28">
        {/* User Info */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card rounded-2xl p-5 border border-border/50 text-center"
        >
          <UserAvatar 
            initials={profile?.display_name?.substring(0, 2).toUpperCase() || user?.email?.substring(0, 2).toUpperCase() || 'U'} 
            size="xl" 
            className="mx-auto" 
          />
          <h2 className="text-xl font-bold mt-3">{profile?.display_name || profile?.username || 'User'}</h2>
          <p className="text-muted-foreground text-sm">{profile?.email || user?.email}</p>
          
          <div className="flex items-center justify-center gap-2 mt-3">
            {profile?.kyc_status === 'approved' ? (
              <VaultBadge variant="success" size="md" className="flex items-center gap-1">
                <CheckCircle className="w-3 h-3" />
                Verified
              </VaultBadge>
            ) : (
              <VaultBadge variant="warning" size="md" className="flex items-center gap-1">
                <AlertCircle className="w-3 h-3" />
                {profile?.kyc_status === 'pending' ? 'KYC Pending' : 'Not Verified'}
              </VaultBadge>
            )}
          </div>
          
          <div className="mt-3 flex items-center justify-center gap-2 text-sm text-muted-foreground">
            <Clock className="w-4 h-4" />
            Account age: {accountAgeDays} days
          </div>
        </motion.div>
        
        {/* Referral Code */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="bg-accent/5 rounded-xl p-4 border border-accent/10"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
              <Gift className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground">Your Referral Code</p>
              <p className="font-semibold font-mono">{referralCode}</p>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="rounded-xl"
              onClick={handleCopyReferral}
            >
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
        
        {/* Holding Timers */}
        {holdingSummary.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="bg-card rounded-xl p-4 border border-border/50"
          >
            <h3 className="font-semibold mb-3 flex items-center gap-2">
              <Clock className="w-4 h-4 text-accent" />
              Holding Timers
            </h3>
            <div className="flex flex-wrap gap-2">
              {holdingSummary.map((item) => (
                <VaultBadge key={item.symbol} variant="accent" size="md">
                  {item.symbol}: {item.daysHeld}d
                </VaultBadge>
              ))}
            </div>
          </motion.div>
        )}
        
        {/* Quick Links */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="bg-card rounded-xl border border-border/50 overflow-hidden"
        >
          <h3 className="font-semibold p-4 pb-2">Quick Links</h3>
          
          <Link to="/app/settings" className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-primary/20 flex items-center justify-center">
              <Settings className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Settings</p>
              <p className="text-sm text-muted-foreground">Security, notifications, theme</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
          
          <Link to="/app/assistant" className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center">
              <Bot className="w-5 h-5 text-accent" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">AI Assistant</p>
              <p className="text-sm text-muted-foreground">Get help with trading</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
          
          <Link to="/app/withdraw" className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-success/20 flex items-center justify-center">
              <ArrowDownToLine className="w-5 h-5 text-success" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Withdraw Funds</p>
              <p className="text-sm text-muted-foreground">Cash out to local currency</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
          
          <Link to="/app/transactions" className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-secondary flex items-center justify-center">
              <History className="w-5 h-5 text-foreground" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Transaction History</p>
              <p className="text-sm text-muted-foreground">View all past transactions</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
          
          <Link to="/app/support" className="w-full flex items-center gap-3 p-4 hover:bg-secondary/50 transition-colors">
            <div className="w-10 h-10 rounded-xl bg-warning/20 flex items-center justify-center">
              <HelpCircle className="w-5 h-5 text-warning" />
            </div>
            <div className="flex-1 text-left">
              <p className="font-medium">Help & Support</p>
              <p className="text-sm text-muted-foreground">FAQs and assistance</p>
            </div>
            <ChevronRight className="w-5 h-5 text-muted-foreground" />
          </Link>
        </motion.div>

        {/* Logout */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <Button
            variant="outline"
            className="w-full h-12 rounded-xl text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
            onClick={handleLogout}
          >
            <LogOut className="w-5 h-5 mr-2" />
            Log Out
          </Button>
        </motion.div>
        
        {/* Version */}
        <div className="text-center py-2 text-xs text-muted-foreground">
          Crypto Pope v1.0.0
        </div>
      </div>
    </PullToRefresh>
  );
}
