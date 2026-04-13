import { useState, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { 
  Copy, ChevronRight, LogOut, Clock, Gift, CheckCircle, AlertCircle,
  Bot, ArrowDownToLine, History, HelpCircle, Settings, Shield, Wallet, TrendingUp,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { TopBar } from '@/components/ui/TopBar';
import { PullToRefresh } from '@/components/PullToRefresh';
import { UserAvatar } from '@/components/UserAvatar';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { 
  fetchTokens, fetchUserWallet, fetchWalletHoldings,
  type Token, type WalletHolding, type Profile,
} from '@/lib/supabaseApi';
import { cn } from '@/lib/utils';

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
      const { data: profileData } = await supabase.from('profiles').select('*').eq('user_id', user.id).single();
      if (profileData) setProfile(profileData as Profile);
      const wallet = await fetchUserWallet(user.id);
      if (wallet) {
        const [holdingsData, tokensData] = await Promise.all([fetchWalletHoldings(wallet.id), fetchTokens()]);
        setHoldings(holdingsData); setTokens(tokensData);
      }
    } catch (error) { console.error('Failed to load data:', error); } finally { setIsLoading(false); }
  }, [user]);

  useEffect(() => { loadData(); }, [loadData]);
  const handleRefresh = useCallback(async () => { await loadData(); onToast('Profile updated!', 'success'); }, [loadData, onToast]);
  
  const handleCopyReferral = () => {
    const code = profile?.referral_code || user?.id.substring(0, 8).toUpperCase() || 'CPOPE';
    navigator.clipboard.writeText(code);
    onToast('Referral code copied!', 'success');
  };
  
  const handleLogout = async () => {
    try { await signOut(); localStorage.removeItem('cryptopope_onboarded'); navigate('/auth/login'); onToast('Logged out successfully', 'success'); }
    catch { onToast('Failed to log out', 'error'); }
  };
  
  const accountAgeDays = profile ? Math.floor((Date.now() - new Date(profile.created_at).getTime()) / 86400000) : 0;
  const totalValue = holdings.reduce((sum, h) => {
    const t = tokens.find(tk => tk.symbol.toLowerCase() === h.token.toLowerCase());
    return sum + (t ? h.total_qty * t.price : 0);
  }, 0);
  const referralCode = profile?.referral_code || user?.id.substring(0, 8).toUpperCase() || 'CPOPE';
  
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
  
  const menuItems = [
    { label: 'Account Settings', desc: 'Security, password, 2FA', icon: Shield, to: '/app/account', color: 'text-blue-400', bg: 'bg-blue-500/10' },
    { label: 'Settings', desc: 'Theme, currency, notifications', icon: Settings, to: '/app/settings', color: 'text-violet-400', bg: 'bg-violet-500/10' },
    { label: 'AI Assistant', desc: 'Get help with trading', icon: Bot, to: '/app/assistant', color: 'text-emerald-400', bg: 'bg-emerald-500/10' },
    { label: 'Withdraw Funds', desc: 'Cash out to local currency', icon: ArrowDownToLine, to: '/app/withdraw', color: 'text-green-400', bg: 'bg-green-500/10' },
    { label: 'Transaction History', desc: 'View all past transactions', icon: History, to: '/app/transactions', color: 'text-cyan-400', bg: 'bg-cyan-500/10' },
    { label: 'Help & Support', desc: 'FAQs and assistance', icon: HelpCircle, to: '/app/support', color: 'text-amber-400', bg: 'bg-amber-500/10' },
  ];
  
  return (
    <PullToRefresh onRefresh={handleRefresh} className="min-h-screen bg-background">
      <TopBar title="Profile" />
      
      <div className="px-4 py-4 space-y-4 max-w-lg mx-auto pb-28">
        {/* Profile Card */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative overflow-hidden rounded-2xl border border-border/30"
          style={{ background: 'linear-gradient(135deg, hsl(var(--card)) 0%, hsl(var(--secondary)) 50%, hsl(var(--card)) 100%)' }}
        >
          <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-accent/8 blur-3xl" />
          <div className="relative p-5 text-center">
            <UserAvatar 
              initials={profile?.display_name?.substring(0, 2).toUpperCase() || user?.email?.substring(0, 2).toUpperCase() || 'U'} 
              size="xl" className="mx-auto ring-2 ring-accent/20 ring-offset-2 ring-offset-background" 
            />
            <h2 className="text-xl font-bold mt-3">{profile?.display_name || profile?.username || 'User'}</h2>
            <p className="text-muted-foreground text-sm">{profile?.email || user?.email}</p>
            
            <div className="flex items-center justify-center gap-2 mt-2.5">
              {profile?.kyc_status === 'approved' ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success/15 text-success text-xs font-semibold">
                  <CheckCircle className="w-3 h-3" />Verified
                </span>
              ) : (
                <Link to="/app/kyc">
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-warning/15 text-warning text-xs font-semibold">
                    <AlertCircle className="w-3 h-3" />{profile?.kyc_status === 'pending' ? 'KYC Pending' : 'Verify Identity'}
                  </span>
                </Link>
              )}
            </div>
            
            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-border/20">
              <div>
                <p className="text-lg font-bold tabular-nums">${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Portfolio</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums">{holdings.length}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Assets</p>
              </div>
              <div>
                <p className="text-lg font-bold tabular-nums">{accountAgeDays}</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Days</p>
              </div>
            </div>
          </div>
        </motion.div>
        
        {/* Referral */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-accent/5 rounded-2xl p-4 border border-accent/10"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-accent/20 flex items-center justify-center"><Gift className="w-5 h-5 text-accent" /></div>
            <div className="flex-1">
              <p className="text-xs text-muted-foreground">Your Referral Code</p>
              <p className="font-semibold font-mono text-sm">{referralCode}</p>
            </div>
            <Button variant="outline" size="sm" className="rounded-xl h-9" onClick={handleCopyReferral}>
              <Copy className="w-4 h-4" />
            </Button>
          </div>
        </motion.div>
        
        {/* Menu */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}
          className="bg-card rounded-2xl border border-border/30 overflow-hidden divide-y divide-border/20"
        >
          {menuItems.map((item) => (
            <Link key={item.label} to={item.to} className="flex items-center gap-3 p-3.5 hover:bg-secondary/30 transition-colors">
              <div className={cn("w-9 h-9 rounded-xl flex items-center justify-center", item.bg)}>
                <item.icon className={cn("w-4 h-4", item.color)} />
              </div>
              <div className="flex-1 text-left min-w-0">
                <p className="font-medium text-sm">{item.label}</p>
                <p className="text-[11px] text-muted-foreground">{item.desc}</p>
              </div>
              <ChevronRight className="w-4 h-4 text-muted-foreground" />
            </Link>
          ))}
        </motion.div>

        {/* Logout */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
          <Button variant="outline" className="w-full h-11 rounded-2xl text-destructive hover:text-destructive hover:bg-destructive/5 border-destructive/15" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />Log Out
          </Button>
        </motion.div>
        
        <div className="text-center py-2 text-[10px] text-muted-foreground">Crypto Pope v1.0.0</div>
      </div>
    </PullToRefresh>
  );
}
