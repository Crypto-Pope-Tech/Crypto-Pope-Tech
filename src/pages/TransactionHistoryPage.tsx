import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  ArrowDownToLine, 
  ArrowUpFromLine, 
  Send, 
  Filter, 
  Search,
  X,
  CheckCircle,
  Clock,
  XCircle,
  Receipt,
  Repeat,
  Download,
  FileText,
} from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { SecondaryNav } from '@/components/ui/SecondaryNav';
import { TokenRowSkeleton } from '@/components/VaultSkeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TransactionReceipt } from '@/components/TransactionReceipt';
import { exportToCSV, exportToPDF } from '@/lib/exportTransactions';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

interface Transaction {
  id: string;
  type: 'deposit' | 'withdrawal' | 'trade' | 'transfer' | 'send' | 'receive';
  amount: number;
  token: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  created_at: string;
  fee?: number;
  external_txid?: string;
  metadata?: Record<string, unknown>;
}

const filterOptions = ['All', 'Deposits', 'Withdrawals', 'Trades', 'Transfers'];

export function TransactionHistoryPage() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTx, setSelectedTx] = useState<Transaction | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);
  
  useEffect(() => {
    if (user) {
      loadTransactions();
    }
  }, [user]);

  const loadTransactions = async () => {
    try {
      // Get user's wallet first
      const { data: wallet } = await supabase
        .from('wallets')
        .select('id')
        .eq('user_id', user!.id)
        .single();

      if (!wallet) {
        setIsLoading(false);
        return;
      }

      // Fetch transactions
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('wallet_id', wallet.id)
        .order('created_at', { ascending: false })
        .limit(100);

      if (error) throw error;
      
      setTransactions((data || []).map(tx => ({
        ...tx,
        type: tx.type as Transaction['type'],
        status: tx.status as Transaction['status'],
        fee: tx.fee || undefined,
        external_txid: tx.external_txid || undefined,
        metadata: (tx.metadata as Record<string, unknown>) || undefined,
      })));
    } catch (error) {
      console.error('Error loading transactions:', error);
    } finally {
      setIsLoading(false);
    }
  };
  
  const filteredTransactions = transactions.filter(tx => {
    if (activeFilter !== 'All') {
      const filterMap: Record<string, string[]> = {
        'Deposits': ['deposit', 'receive'],
        'Withdrawals': ['withdrawal', 'send'],
        'Trades': ['trade'],
        'Transfers': ['transfer', 'send', 'receive'],
      };
      if (!filterMap[activeFilter]?.includes(tx.type)) {
        return false;
      }
    }
    
    if (searchQuery) {
      const matchesToken = tx.token.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesAmount = tx.amount.toString().includes(searchQuery);
      const matchesId = tx.id.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesToken || matchesAmount || matchesId;
    }
    
    return true;
  });
  
  const typeConfig = {
    deposit: { icon: ArrowDownToLine, color: 'text-success', bg: 'bg-success/10', label: 'Deposit' },
    withdrawal: { icon: ArrowUpFromLine, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Withdrawal' },
    trade: { icon: Repeat, color: 'text-primary', bg: 'bg-primary/10', label: 'Trade' },
    transfer: { icon: ArrowUpFromLine, color: 'text-warning', bg: 'bg-warning/10', label: 'Transfer' },
    send: { icon: Send, color: 'text-destructive', bg: 'bg-destructive/10', label: 'Sent' },
    receive: { icon: ArrowDownToLine, color: 'text-success', bg: 'bg-success/10', label: 'Received' },
  };
  
  const statusConfig = {
    completed: { icon: CheckCircle, color: 'text-success', label: 'Completed' },
    pending: { icon: Clock, color: 'text-warning', label: 'Pending' },
    processing: { icon: Clock, color: 'text-primary', label: 'Processing' },
    failed: { icon: XCircle, color: 'text-destructive', label: 'Failed' },
    cancelled: { icon: XCircle, color: 'text-muted-foreground', label: 'Cancelled' },
  };
  
  return (
    <div className="min-h-screen bg-background pb-24">
      <TopBar title="Transaction History" showBack />
      
      <div className="px-4 py-4 space-y-4 max-w-lg mx-auto">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
          <Input
            type="text"
            placeholder="Search transactions..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-12 pl-12 rounded-xl bg-secondary border-border/50"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-4 top-1/2 -translate-y-1/2"
            >
              <X className="w-4 h-4 text-muted-foreground" />
            </button>
          )}
        </div>

        {/* Export Buttons */}
        {filteredTransactions.length > 0 && (
          <div className="flex gap-2">
            <button
              onClick={() => exportToCSV(filteredTransactions)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-sm font-medium hover:bg-muted transition-colors"
            >
              <Download className="w-4 h-4" />
              CSV
            </button>
            <button
              onClick={() => exportToPDF(filteredTransactions)}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-secondary text-sm font-medium hover:bg-muted transition-colors"
            >
              <FileText className="w-4 h-4" />
              PDF
            </button>
          </div>
        )}
        
        {/* Filter Tabs */}
        <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
          {filterOptions.map((filter) => (
            <button
              key={filter}
              onClick={() => setActiveFilter(filter)}
              className={cn(
                "px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap",
                activeFilter === filter
                  ? "bg-accent text-accent-foreground"
                  : "bg-secondary text-muted-foreground"
              )}
            >
              {filter}
            </button>
          ))}
        </div>
        
        {/* Transaction List */}
        <div className="space-y-2">
          {isLoading ? (
            Array.from({ length: 5 }).map((_, i) => (
              <TokenRowSkeleton key={i} />
            ))
          ) : filteredTransactions.length === 0 ? (
            <div className="text-center py-16">
              <Filter className="w-12 h-12 mx-auto mb-4 text-muted-foreground/50" />
              <h3 className="font-semibold text-lg mb-2">No Transactions Found</h3>
              <p className="text-muted-foreground text-sm">
                {searchQuery ? 'Try a different search term' : 'No transactions match the selected filter'}
              </p>
            </div>
          ) : (
            filteredTransactions.map((tx, index) => {
              const config = typeConfig[tx.type] || typeConfig.transfer;
              const status = statusConfig[tx.status] || statusConfig.pending;
              const Icon = config.icon;
              
              return (
                <motion.button
                  key={tx.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.03 }}
                  onClick={() => {
                    setSelectedTx(tx);
                    setShowReceipt(true);
                  }}
                  className="w-full flex items-center gap-3 p-4 rounded-xl bg-card border border-border/50 hover:bg-card/80 transition-colors"
                >
                  <div className={cn("p-2.5 rounded-xl", config.bg)}>
                    <Icon className={cn("w-5 h-5", config.color)} />
                  </div>
                  
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold">{config.label}</span>
                      <span className="text-muted-foreground">{tx.token}</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span>{format(new Date(tx.created_at), 'MMM d, yyyy')}</span>
                      <span>•</span>
                      <span className={status.color}>{status.label}</span>
                    </div>
                  </div>
                  
                  <div className="text-right flex items-center gap-2">
                    <div>
                      <p className={cn("font-semibold tabular-nums", config.color)}>
                        {tx.type === 'withdrawal' || tx.type === 'send' ? '-' : '+'}
                        {tx.amount.toLocaleString(undefined, { maximumFractionDigits: 8 })}
                      </p>
                      {tx.fee && tx.fee > 0 && (
                        <p className="text-xs text-muted-foreground">
                          Fee: {tx.fee}
                        </p>
                      )}
                    </div>
                    <Receipt className="w-4 h-4 text-muted-foreground" />
                  </div>
                </motion.button>
              );
            })
          )}
        </div>
      </div>
      
      {/* Transaction Receipt Modal */}
      {selectedTx && (
        <TransactionReceipt
          transaction={selectedTx}
          open={showReceipt}
          onOpenChange={setShowReceipt}
        />
      )}
      
      <SecondaryNav />
    </div>
  );
}
