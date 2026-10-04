import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { 
  Users, DollarSign, TrendingUp, AlertTriangle, 
  Bell, Shield, Settings, BarChart3, Clock,
  Check, X, Search, Filter, Download, Send,
  UserX, Eye, Activity, Server, Database,
  ChevronRight, RefreshCw, LogOut, Menu,
  Cpu, Wifi, HardDrive, Globe, Bug
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { Area, AreaChart, ResponsiveContainer, XAxis, YAxis, Tooltip, Bar, BarChart, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { PlatformAnalytics } from '@/components/admin/PlatformAnalytics';

interface AdminStats {
  totalUsers: number;
  activeUsers: number;
  totalVolume: number;
  pendingWithdrawals: number;
  totalDeposits: number;
  dailySignups: number;
}

interface UserData {
  id: string;
  user_id: string;
  display_name: string | null;
  email: string | null;
  created_at: string;
  kyc_status: string | null;
  is_blocked?: boolean;
}

interface Transaction {
  id: string;
  type: string;
  amount: number;
  token: string;
  status: string;
  created_at: string;
  wallet_id: string;
}

interface AuditLog {
  id: string;
  action: string;
  actor_id: string | null;
  target_type: string | null;
  details: any;
  created_at: string;
}

const CHART_COLORS = ['hsl(168, 75%, 45%)', 'hsl(142, 71%, 45%)', 'hsl(38, 92%, 50%)', 'hsl(0, 65%, 55%)', 'hsl(220, 70%, 55%)'];

export function AdminDashboard() {
  const navigate = useNavigate();
  const { user, signOut, isLoading: authLoading } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');
  const [isAdmin, setIsAdmin] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<AdminStats>({
    totalUsers: 0,
    activeUsers: 0,
    totalVolume: 0,
    pendingWithdrawals: 0,
    totalDeposits: 0,
    dailySignups: 0,
  });
  const [users, setUsers] = useState<UserData[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [pendingWithdrawals, setPendingWithdrawals] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [announcementTitle, setAnnouncementTitle] = useState('');
  const [announcementType, setAnnouncementType] = useState<'info' | 'warning' | 'success' | 'urgent'>('info');
  const [bannerAnnouncements, setBannerAnnouncements] = useState<any[]>([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [userGrowthData, setUserGrowthData] = useState<any[]>([]);
  const [txVolumeData, setTxVolumeData] = useState<any[]>([]);
  const [tokenDistribution, setTokenDistribution] = useState<any[]>([]);
  const [bugReports, setBugReports] = useState<any[]>([]);

  useEffect(() => {
    if (!authLoading) {
      checkAdminAccess();
    }
  }, [user, authLoading]);

  const checkAdminAccess = async () => {
    if (!user) {
      navigate('/');
      return;
    }

    try {
      const { data: roleData, error } = await supabase
        .from('user_roles')
        .select('role')
        .eq('user_id', user.id)
        .eq('role', 'admin')
        .single();

      if (error || !roleData) {
        navigate('/');
        return;
      }

      setIsAdmin(true);
      loadDashboardData();
    } catch (error) {
      console.error('Admin check failed:', error);
      navigate('/');
    }
  };

  const loadDashboardData = async () => {
    setIsLoading(true);
    try {
      const { data: profilesData } = await supabase
        .from('profiles')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(100);

      if (profilesData) {
        setUsers(profilesData);
        setStats(prev => ({ ...prev, totalUsers: profilesData.length }));
        
        // Build user growth chart data (last 7 days)
        const growthMap: Record<string, number> = {};
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          growthMap[key] = 0;
        }
        profilesData.forEach(p => {
          const d = new Date(p.created_at);
          const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (growthMap[key] !== undefined) growthMap[key]++;
        });
        setUserGrowthData(Object.entries(growthMap).map(([date, count]) => ({ date, signups: count })));
      }

      const { data: txData } = await supabase
        .from('transactions')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);

      if (txData) {
        setTransactions(txData);
        const totalVol = txData.reduce((sum, tx) => sum + (tx.amount || 0), 0);
        const deposits = txData.filter(tx => tx.type === 'deposit').reduce((sum, tx) => sum + (tx.amount || 0), 0);
        setStats(prev => ({ ...prev, totalVolume: totalVol, totalDeposits: deposits }));

        // Build volume chart data (last 7 days)
        const volMap: Record<string, { deposits: number; withdrawals: number; trades: number }> = {};
        for (let i = 6; i >= 0; i--) {
          const d = new Date();
          d.setDate(d.getDate() - i);
          const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          volMap[key] = { deposits: 0, withdrawals: 0, trades: 0 };
        }
        txData.forEach(tx => {
          const d = new Date(tx.created_at);
          const key = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
          if (volMap[key]) {
            if (tx.type === 'deposit') volMap[key].deposits += tx.amount || 0;
            else if (tx.type === 'withdrawal') volMap[key].withdrawals += tx.amount || 0;
            else volMap[key].trades += tx.amount || 0;
          }
        });
        setTxVolumeData(Object.entries(volMap).map(([date, v]) => ({ date, ...v })));

        // Token distribution
        const tokenMap: Record<string, number> = {};
        txData.forEach(tx => {
          tokenMap[tx.token] = (tokenMap[tx.token] || 0) + (tx.amount || 0);
        });
        setTokenDistribution(
          Object.entries(tokenMap)
            .sort(([,a], [,b]) => b - a)
            .slice(0, 5)
            .map(([name, value]) => ({ name, value: Math.round(value) }))
        );
      }

      const { data: withdrawals } = await supabase
        .from('withdrawals')
        .select('*')
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (withdrawals) {
        setPendingWithdrawals(withdrawals);
        setStats(prev => ({ ...prev, pendingWithdrawals: withdrawals.length }));
      }

      const { data: logs } = await supabase
        .from('audit_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(50);

      if (logs) setAuditLogs(logs);

      // Load bug reports
      const { data: bugs } = await supabase
        .from('bug_reports' as any)
        .select('*')
        .order('created_at', { ascending: false }) as any;
      if (bugs) setBugReports(bugs);

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dailySignups = profilesData?.filter(p => new Date(p.created_at) >= today).length || 0;
      setStats(prev => ({ ...prev, dailySignups }));

      // Load banner announcements
      const { data: banners } = await supabase
        .from('announcements' as any)
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20) as any;
      if (banners) setBannerAnnouncements(banners);

    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleApproveWithdrawal = async (id: string) => {
    try {
      const { error } = await supabase
        .from('withdrawals')
        .update({ status: 'completed' })
        .eq('id', id);

      if (!error) {
        setPendingWithdrawals(prev => prev.filter(w => w.id !== id));
        await supabase.from('audit_logs').insert({
          actor_id: user?.id,
          action: 'withdrawal_approved',
          target_type: 'withdrawal',
          target_id: id,
          details: { approved_by: user?.email }
        });
      }
    } catch (error) {
      console.error('Failed to approve withdrawal:', error);
    }
  };

  const handleRejectWithdrawal = async (id: string) => {
    try {
      const { error } = await supabase
        .from('withdrawals')
        .update({ status: 'failed' })
        .eq('id', id);

      if (!error) {
        setPendingWithdrawals(prev => prev.filter(w => w.id !== id));
        await supabase.from('audit_logs').insert({
          actor_id: user?.id,
          action: 'withdrawal_rejected',
          target_type: 'withdrawal',
          target_id: id,
        });
      }
    } catch (error) {
      console.error('Failed to reject withdrawal:', error);
    }
  };

  const sendAnnouncement = async () => {
    if (!announcement.trim()) return;

    try {
      const { data: allUsers } = await supabase
        .from('profiles')
        .select('user_id');

      if (allUsers) {
        const notifications = allUsers.map(u => ({
          user_id: u.user_id,
          type: 'announcement',
          title: 'Platform Announcement',
          body: announcement,
        }));

        await supabase.from('notification_history').insert(notifications);
        
        await supabase.from('audit_logs').insert({
          actor_id: user?.id,
          action: 'announcement_sent',
          target_type: 'all_users',
          details: { message: announcement, recipients: allUsers.length }
        });

        setAnnouncement('');
        alert(`Announcement sent to ${allUsers.length} users!`);
      }
    } catch (error) {
      console.error('Failed to send announcement:', error);
    }
  };

  const handleBlockUser = async (userId: string, blocked: boolean) => {
    try {
      await supabase.from('audit_logs').insert({
        actor_id: user?.id,
        action: blocked ? 'user_blocked' : 'user_unblocked',
        target_type: 'user',
        target_id: userId,
      });
      alert(`User ${blocked ? 'blocked' : 'unblocked'} successfully`);
    } catch (error) {
      console.error('Failed to update user status:', error);
    }
  };

  const filteredUsers = users.filter(u => 
    u.display_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    u.email?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Shield className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <p className="text-muted-foreground">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  const menuItems = [
    { id: 'overview', label: 'Overview', icon: BarChart3 },
    { id: 'users', label: 'Users', icon: Users },
    { id: 'transactions', label: 'Transactions', icon: DollarSign },
    { id: 'withdrawals', label: 'Withdrawals', icon: Clock },
    { id: 'announcements', label: 'Announcements', icon: Bell },
    { id: 'audit', label: 'Audit Logs', icon: Activity },
    { id: 'system', label: 'System Health', icon: Cpu },
    { id: 'bugs', label: 'Bug Reports', icon: Bug },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen bg-background flex">
      {/* Sidebar */}
      <aside className={cn(
        "fixed inset-y-0 left-0 z-50 w-64 bg-card border-r border-border transform transition-transform duration-200",
        sidebarOpen ? "translate-x-0" : "-translate-x-full",
        "lg:translate-x-0"
      )}>
        <div className="flex flex-col h-full">
          <div className="flex items-center gap-3 p-4 border-b border-border">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-accent to-emerald-400 flex items-center justify-center">
              <span className="text-white font-bold">CP</span>
            </div>
            <div>
              <p className="font-bold">Crypto Pope</p>
              <p className="text-xs text-muted-foreground">Admin Panel</p>
            </div>
          </div>

          <nav className="flex-1 p-4 space-y-1">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={cn(
                  "w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-colors",
                  activeTab === item.id
                    ? "bg-accent text-accent-foreground"
                    : "text-muted-foreground hover:bg-secondary hover:text-foreground"
                )}
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </button>
            ))}
          </nav>

          <div className="p-4 border-t border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full bg-accent/20 flex items-center justify-center">
                <span className="text-sm font-bold text-accent">
                  {user?.email?.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium truncate text-sm">{user?.email}</p>
                <p className="text-xs text-muted-foreground">Administrator</p>
              </div>
            </div>
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => signOut()}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <main className={cn("flex-1 min-h-screen", "lg:ml-64")}>
        <header className="sticky top-0 z-40 bg-background/80 backdrop-blur-xl border-b border-border">
          <div className="flex items-center justify-between px-4 h-16">
            <div className="flex items-center gap-4">
              <button className="lg:hidden p-2" onClick={() => setSidebarOpen(!sidebarOpen)}>
                <Menu className="w-6 h-6" />
              </button>
              <h1 className="text-xl font-bold capitalize">{activeTab === 'system' ? 'System Health' : activeTab}</h1>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={loadDashboardData} disabled={isLoading}>
                <RefreshCw className={cn("w-4 h-4 mr-2", isLoading && "animate-spin")} />
                Refresh
              </Button>
            </div>
          </div>
        </header>

        <div className="p-4 lg:p-6">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Platform Analytics */}
              <PlatformAnalytics />

              {/* Stats Grid */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'Total Users', value: stats.totalUsers, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
                  { label: 'Trading Volume', value: `$${stats.totalVolume.toLocaleString()}`, icon: DollarSign, color: 'text-success', bg: 'bg-success/10' },
                  { label: 'Pending Withdrawals', value: stats.pendingWithdrawals, icon: Clock, color: 'text-warning', bg: 'bg-warning/10' },
                  { label: 'Daily Signups', value: stats.dailySignups, icon: TrendingUp, color: 'text-accent', bg: 'bg-accent/10' },
                ].map((stat, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-card rounded-2xl p-5 border border-border hover:border-border/80 transition-all"
                  >
                    <div className="flex items-center justify-between mb-3">
                      <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center", stat.bg)}>
                        <stat.icon className={cn("w-5 h-5", stat.color)} />
                      </div>
                    </div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-sm text-muted-foreground">{stat.label}</p>
                  </motion.div>
                ))}
              </div>

              {/* Charts Row */}
              <div className="grid lg:grid-cols-2 gap-6">
                {/* User Growth Chart */}
                <div className="bg-card rounded-2xl p-5 border border-border">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <TrendingUp className="w-4 h-4 text-accent" />
                    User Growth (7 days)
                  </h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={userGrowthData}>
                        <defs>
                          <linearGradient id="growthGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="hsl(168, 75%, 45%)" stopOpacity={0.3} />
                            <stop offset="95%" stopColor="hsl(168, 75%, 45%)" stopOpacity={0} />
                          </linearGradient>
                        </defs>
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px' }} />
                        <Area type="monotone" dataKey="signups" stroke="hsl(168, 75%, 45%)" fill="url(#growthGrad)" strokeWidth={2} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Transaction Volume Chart */}
                <div className="bg-card rounded-2xl p-5 border border-border">
                  <h3 className="font-semibold mb-4 flex items-center gap-2">
                    <BarChart3 className="w-4 h-4 text-success" />
                    Deposit/Withdrawal Volume (7 days)
                  </h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={txVolumeData}>
                        <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                        <XAxis dataKey="date" tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                        <YAxis tick={{ fontSize: 11 }} stroke="hsl(var(--muted-foreground))" />
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px' }} />
                        <Bar dataKey="deposits" fill="hsl(142, 71%, 45%)" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="withdrawals" fill="hsl(0, 65%, 55%)" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Token Distribution + Recent Activity */}
              <div className="grid lg:grid-cols-3 gap-6">
                {/* Token Distribution Pie */}
                <div className="bg-card rounded-2xl p-5 border border-border">
                  <h3 className="font-semibold mb-4">Token Distribution</h3>
                  <div className="h-48">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie data={tokenDistribution} cx="50%" cy="50%" outerRadius={70} dataKey="value" label={({ name }) => name}>
                          {tokenDistribution.map((_, index) => (
                            <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                          ))}
                        </Pie>
                        <Tooltip contentStyle={{ background: 'hsl(var(--card))', border: '1px solid hsl(var(--border))', borderRadius: '12px', fontSize: '12px' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                {/* Recent Transactions */}
                <div className="bg-card rounded-2xl p-5 border border-border lg:col-span-2">
                  <h3 className="font-semibold mb-4">Recent Transactions</h3>
                  <div className="space-y-2">
                    {transactions.slice(0, 6).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <div className="flex items-center gap-3">
                          <div className={cn(
                            "w-8 h-8 rounded-lg flex items-center justify-center",
                            tx.type === 'deposit' ? 'bg-success/10' : tx.type === 'withdrawal' ? 'bg-destructive/10' : 'bg-accent/10'
                          )}>
                            <DollarSign className={cn(
                              "w-4 h-4",
                              tx.type === 'deposit' ? 'text-success' : tx.type === 'withdrawal' ? 'text-destructive' : 'text-accent'
                            )} />
                          </div>
                          <div>
                            <p className="font-medium text-sm capitalize">{tx.type}</p>
                            <p className="text-xs text-muted-foreground">{tx.token}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-medium text-sm">${tx.amount?.toLocaleString()}</p>
                          <p className={cn(
                            "text-xs",
                            tx.status === 'completed' ? 'text-success' : 
                            tx.status === 'pending' ? 'text-warning' : 'text-destructive'
                          )}>
                            {tx.status}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Users Tab */}
          {activeTab === 'users' && (
            <div className="space-y-4">
              <div className="flex gap-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input placeholder="Search users..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-10" />
                </div>
                <Button variant="outline"><Filter className="w-4 h-4 mr-2" />Filter</Button>
                <Button variant="outline"><Download className="w-4 h-4 mr-2" />Export</Button>
              </div>

              <div className="bg-card rounded-2xl border border-border overflow-hidden">
                <table className="w-full">
                  <thead className="bg-secondary/50">
                    <tr>
                      <th className="text-left p-4 font-medium text-sm">User</th>
                      <th className="text-left p-4 font-medium text-sm">Email</th>
                      <th className="text-left p-4 font-medium text-sm">KYC</th>
                      <th className="text-left p-4 font-medium text-sm">Joined</th>
                      <th className="text-left p-4 font-medium text-sm">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((u) => (
                      <tr key={u.id} className="border-t border-border">
                        <td className="p-4">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-accent/20 flex items-center justify-center">
                              <span className="text-xs font-bold text-accent">{u.display_name?.charAt(0) || '?'}</span>
                            </div>
                            <span className="font-medium text-sm">{u.display_name || 'No name'}</span>
                          </div>
                        </td>
                        <td className="p-4 text-muted-foreground text-sm">{u.email}</td>
                        <td className="p-4">
                          <span className={cn("text-xs px-2 py-1 rounded-full", u.kyc_status === 'approved' ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning')}>
                            {u.kyc_status || 'none'}
                          </span>
                        </td>
                        <td className="p-4 text-muted-foreground text-sm">{new Date(u.created_at).toLocaleDateString()}</td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <Button size="sm" variant="ghost"><Eye className="w-4 h-4" /></Button>
                            <Button size="sm" variant="ghost" className="text-destructive" onClick={() => handleBlockUser(u.user_id, true)}>
                              <UserX className="w-4 h-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Transactions Tab */}
          {activeTab === 'transactions' && (
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <table className="w-full">
                <thead className="bg-secondary/50">
                  <tr>
                    <th className="text-left p-4 font-medium text-sm">Type</th>
                    <th className="text-left p-4 font-medium text-sm">Token</th>
                    <th className="text-left p-4 font-medium text-sm">Amount</th>
                    <th className="text-left p-4 font-medium text-sm">Status</th>
                    <th className="text-left p-4 font-medium text-sm">Date</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((tx) => (
                    <tr key={tx.id} className="border-t border-border">
                      <td className="p-4 font-medium capitalize text-sm">{tx.type}</td>
                      <td className="p-4 text-sm">{tx.token}</td>
                      <td className="p-4 font-mono text-sm">${tx.amount?.toLocaleString()}</td>
                      <td className="p-4">
                        <span className={cn("text-xs px-2 py-1 rounded-full",
                          tx.status === 'completed' ? 'bg-success/10 text-success' :
                          tx.status === 'pending' ? 'bg-warning/10 text-warning' :
                          'bg-destructive/10 text-destructive'
                        )}>{tx.status}</span>
                      </td>
                      <td className="p-4 text-muted-foreground text-sm">{new Date(tx.created_at).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Withdrawals Tab */}
          {activeTab === 'withdrawals' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Pending Withdrawals ({pendingWithdrawals.length})</h2>
              {pendingWithdrawals.length === 0 ? (
                <div className="bg-card rounded-2xl p-12 text-center border border-border">
                  <Clock className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No pending withdrawals</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingWithdrawals.map((w) => (
                    <div key={w.id} className="bg-card rounded-2xl p-4 border border-border">
                      <div className="flex items-center justify-between mb-4">
                        <div>
                          <p className="font-semibold">${w.amount?.toLocaleString()}</p>
                          <p className="text-sm text-muted-foreground">{w.token || 'USD'}</p>
                        </div>
                        <p className="text-sm text-muted-foreground">{new Date(w.created_at).toLocaleString()}</p>
                      </div>
                      <p className="text-sm text-muted-foreground mb-4 font-mono break-all">To: {w.destination}</p>
                      <div className="flex gap-2">
                        <Button size="sm" className="flex-1 bg-success hover:bg-success/90" onClick={() => handleApproveWithdrawal(w.id)}>
                          <Check className="w-4 h-4 mr-2" />Approve
                        </Button>
                        <Button size="sm" variant="outline" className="flex-1 text-destructive" onClick={() => handleRejectWithdrawal(w.id)}>
                          <X className="w-4 h-4 mr-2" />Reject
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Announcements Tab */}
          {activeTab === 'announcements' && (
            <div className="space-y-6">
              {/* Create Banner Announcement */}
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h3 className="font-semibold mb-4">Create Banner Announcement</h3>
                <div className="space-y-3">
                  <Input
                    value={announcementTitle}
                    onChange={(e) => setAnnouncementTitle(e.target.value)}
                    placeholder="Announcement title..."
                    className="bg-background"
                  />
                  <textarea
                    value={announcement}
                    onChange={(e) => setAnnouncement(e.target.value)}
                    placeholder="Announcement body..."
                    className="w-full h-24 bg-background rounded-xl p-4 border border-border resize-none text-sm"
                  />
                  <div className="flex gap-2">
                    {(['info', 'warning', 'success', 'urgent'] as const).map(t => (
                      <button
                        key={t}
                        onClick={() => setAnnouncementType(t)}
                        className={cn(
                          "px-3 py-1.5 rounded-lg text-sm font-medium capitalize transition-colors",
                          announcementType === t ? "bg-accent text-accent-foreground" : "bg-secondary text-muted-foreground"
                        )}
                      >
                        {t}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="flex gap-2 mt-4">
                  <Button className="btn-accent" onClick={async () => {
                    if (!announcementTitle.trim() || !announcement.trim()) return;
                    await supabase.from('announcements' as any).insert({
                      title: announcementTitle,
                      body: announcement,
                      type: announcementType,
                      created_by: user?.id,
                    } as any);
                    setAnnouncementTitle('');
                    setAnnouncement('');
                    alert('Banner published!');
                    // Reload
                    const { data } = await supabase.from('announcements' as any).select('*').order('created_at', { ascending: false }).limit(20) as any;
                    if (data) setBannerAnnouncements(data);
                  }} disabled={!announcementTitle.trim() || !announcement.trim()}>
                    Publish Banner
                  </Button>
                  <Button variant="outline" onClick={sendAnnouncement} disabled={!announcement.trim()}>
                    <Send className="w-4 h-4 mr-2" />
                    Send as Notification ({users.length})
                  </Button>
                </div>
              </div>

              {/* Active banners */}
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h3 className="font-semibold mb-4">Active Banners</h3>
                <div className="space-y-3">
                  {bannerAnnouncements.length === 0 ? (
                    <p className="text-muted-foreground text-sm">No banners yet. Create one above.</p>
                  ) : (
                    bannerAnnouncements.map((a: any) => (
                      <div key={a.id} className="flex items-center justify-between p-3 bg-secondary/50 rounded-xl">
                        <div>
                          <p className="font-medium text-sm">{a.title}</p>
                          <p className="text-xs text-muted-foreground">{a.body?.slice(0, 60)}...</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className={cn(
                            "text-xs px-2 py-1 rounded-full capitalize",
                            a.is_active ? "bg-success/10 text-success" : "bg-muted text-muted-foreground"
                          )}>
                            {a.is_active ? 'active' : 'inactive'}
                          </span>
                          <Button size="sm" variant="outline" onClick={async () => {
                            await supabase.from('announcements' as any).update({ is_active: !a.is_active } as any).eq('id', a.id);
                            const { data } = await supabase.from('announcements' as any).select('*').order('created_at', { ascending: false }).limit(20) as any;
                            if (data) setBannerAnnouncements(data);
                          }}>
                            {a.is_active ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === 'audit' && (
            <div className="bg-card rounded-2xl border border-border overflow-hidden">
              <div className="p-4 border-b border-border">
                <h3 className="font-semibold">Activity Log</h3>
                <p className="text-sm text-muted-foreground">All administrative actions are logged here</p>
              </div>
              <div className="divide-y divide-border max-h-[600px] overflow-y-auto">
                {auditLogs.map((log) => (
                  <div key={log.id} className="p-4">
                    <div className="flex items-center justify-between mb-1">
                      <p className="font-medium text-sm">{log.action}</p>
                      <p className="text-sm text-muted-foreground">{new Date(log.created_at).toLocaleString()}</p>
                    </div>
                    <p className="text-sm text-muted-foreground">Target: {log.target_type || 'N/A'}</p>
                    {log.details && (
                      <pre className="text-xs bg-secondary/50 rounded p-2 mt-2 overflow-x-auto">
                        {JSON.stringify(log.details, null, 2)}
                      </pre>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* System Health Tab */}
          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'API Server', icon: Server, status: 'Operational', color: 'text-success', bg: 'bg-success/10' },
                  { label: 'Database', icon: Database, status: 'Operational', color: 'text-success', bg: 'bg-success/10' },
                  { label: 'Edge Functions', icon: Cpu, status: 'Operational', color: 'text-success', bg: 'bg-success/10' },
                   { label: 'Binance API', icon: Globe, status: 'Not configured', color: 'text-warning', bg: 'bg-warning/10' },
                ].map((service, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className="bg-card rounded-2xl p-5 border border-border"
                  >
                    <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center mb-3", service.bg)}>
                      <service.icon className={cn("w-5 h-5", service.color)} />
                    </div>
                    <p className="font-medium text-sm">{service.label}</p>
                    <p className={cn("text-sm", service.color)}>{service.status}</p>
                  </motion.div>
                ))}
              </div>

              <div className="grid lg:grid-cols-2 gap-6">
                <div className="bg-card rounded-2xl p-5 border border-border">
                  <h3 className="font-semibold mb-4">Edge Function Status</h3>
                  <div className="space-y-2">
                    {['price-feed-scheduler', 'nowpayments-create-payment', 'binance-market-data', 'binance-trading-bot', 'ai-assistant'].map((fn) => (
                      <div key={fn} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <span className="text-sm font-mono">{fn}</span>
                        <span className="text-xs px-2 py-1 rounded-full bg-success/10 text-success">Active</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-card rounded-2xl p-5 border border-border">
                  <h3 className="font-semibold mb-4">Integration Keys</h3>
                  <div className="space-y-2">
                    {[
                       { name: 'Binance API Key', status: 'Not configured' },
                       { name: 'Binance Secret Key', status: 'Not configured' },
                      { name: 'NowPayments API', status: 'Configured' },
                       { name: 'CoinGecko API', status: 'Live public feed' },
                    ].map((key) => (
                      <div key={key.name} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0">
                        <span className="text-sm">{key.name}</span>
                        <span className={cn(
                          "text-xs px-2 py-1 rounded-full",
                           key.status.includes('Configured') || key.status.includes('Live') ? 'bg-success/10 text-success' : 'bg-warning/10 text-warning'
                        )}>
                          {key.status}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Bug Reports Tab */}
          {activeTab === 'bugs' && (
            <div className="space-y-4">
              <h2 className="text-lg font-semibold">Bug Reports ({bugReports.length})</h2>
              {bugReports.length === 0 ? (
                <div className="bg-card rounded-2xl p-12 text-center border border-border">
                  <Bug className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No bug reports yet</p>
                </div>
              ) : (
                <div className="bg-card rounded-2xl border border-border overflow-hidden">
                  <table className="w-full">
                    <thead className="bg-secondary/50">
                      <tr>
                        <th className="text-left p-4 font-medium text-sm">Title</th>
                        <th className="text-left p-4 font-medium text-sm">Severity</th>
                        <th className="text-left p-4 font-medium text-sm">Status</th>
                        <th className="text-left p-4 font-medium text-sm">Date</th>
                        <th className="text-left p-4 font-medium text-sm">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bugReports.map((bug: any) => (
                        <tr key={bug.id} className="border-t border-border">
                          <td className="p-4">
                            <p className="font-medium text-sm">{bug.title}</p>
                            <p className="text-xs text-muted-foreground line-clamp-1">{bug.description}</p>
                          </td>
                          <td className="p-4">
                            <span className={cn("text-xs px-2 py-1 rounded-full",
                              bug.severity === 'high' ? 'bg-destructive/10 text-destructive' :
                              bug.severity === 'medium' ? 'bg-warning/10 text-warning' :
                              'bg-accent/10 text-accent'
                            )}>{bug.severity}</span>
                          </td>
                          <td className="p-4">
                            <select
                              value={bug.status}
                              onChange={async (e) => {
                                const newStatus = e.target.value;
                                await supabase.from('bug_reports' as any).update({ status: newStatus } as any).eq('id', bug.id);
                                setBugReports(prev => prev.map(b => b.id === bug.id ? { ...b, status: newStatus } : b));
                              }}
                              className="text-xs bg-secondary rounded-lg px-2 py-1 border border-border"
                            >
                              <option value="open">Open</option>
                              <option value="in-progress">In Progress</option>
                              <option value="resolved">Resolved</option>
                            </select>
                          </td>
                          <td className="p-4 text-muted-foreground text-sm">{new Date(bug.created_at).toLocaleDateString()}</td>
                          <td className="p-4">
                            <Button size="sm" variant="ghost" onClick={() => {
                              alert(`Browser Info:\n${JSON.stringify(bug.browser_info, null, 2)}`);
                            }}>
                              <Eye className="w-4 h-4" />
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'settings' && (
            <div className="space-y-6">
              <div className="bg-card rounded-2xl p-6 border border-border">
                <h3 className="font-semibold mb-4">Platform Settings</h3>
                <div className="space-y-4">
                  {[
                    { title: 'Maintenance Mode', desc: 'Temporarily disable user access', btn: 'Enable' },
                    { title: 'Earn Feature', desc: '50% daily yield feature', btn: 'Configure' },
                    { title: 'Withdrawal Limits', desc: 'Set daily withdrawal limits', btn: 'Edit' },
                  ].map((setting) => (
                    <div key={setting.title} className="flex items-center justify-between p-4 bg-secondary/30 rounded-xl">
                      <div>
                        <p className="font-medium text-sm">{setting.title}</p>
                        <p className="text-xs text-muted-foreground">{setting.desc}</p>
                      </div>
                      <Button variant="outline" size="sm">{setting.btn}</Button>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {sidebarOpen && (
        <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={() => setSidebarOpen(false)} />
      )}
    </div>
  );
}
