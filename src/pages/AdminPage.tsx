import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Shield, Check, X, Clock, ArrowDownToLine, ArrowUpFromLine } from 'lucide-react';
import { TopBar } from '@/components/ui/TopBar';
import { VaultBadge } from '@/components/VaultBadge';
import { Button } from '@/components/ui/button';
import { supabase } from '@/integrations/supabase/client';
import { cn } from '@/lib/utils';

interface AdminPageProps {
  onToast: (message: string, type?: 'success' | 'error') => void;
}

interface Approval {
  id: string;
  type: 'deposit' | 'withdraw';
  userId: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export function AdminPage({ onToast }: AdminPageProps) {
  const [approvals, setApprovals] = useState<Approval[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [processingId, setProcessingId] = useState<string | null>(null);
  const [auditLog, setAuditLog] = useState<{ action: string; timestamp: string }[]>([]);
  
  useEffect(() => {
    const loadApprovals = async () => {
      try {
        const { data, error } = await supabase
          .from('withdrawals')
          .select('id, user_id, amount, status, created_at')
          .eq('status', 'pending')
          .order('created_at', { ascending: false });
        if (error) throw error;
        setApprovals((data || []).map((row) => ({
          id: row.id,
          type: 'withdraw',
          userId: row.user_id,
          amount: Number(row.amount),
          status: 'pending',
          createdAt: row.created_at,
        })));
      } catch (error) {
        console.error('Failed to load approvals:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadApprovals();
  }, []);
  
  const handleApprove = async (id: string) => {
    setProcessingId(id);
    try {
      const { error } = await supabase
        .from('withdrawals')
        .update({ status: 'processing' })
        .eq('id', id)
        .eq('status', 'pending');
      if (error) throw error;
      setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'approved' as const } : a));
      setAuditLog(prev => [...prev, { 
        action: `Approved transaction ${id}`, 
        timestamp: new Date().toISOString() 
      }]);
      onToast('Transaction approved', 'success');
    } catch (error) {
      onToast('Failed to approve', 'error');
    } finally {
      setProcessingId(null);
    }
  };
  
  const handleReject = async (id: string) => {
    setProcessingId(id);
    try {
      const { error } = await supabase
        .from('withdrawals')
        .update({ status: 'cancelled' })
        .eq('id', id)
        .eq('status', 'pending');
      if (error) throw error;
      setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: 'rejected' as const } : a));
      setAuditLog(prev => [...prev, { 
        action: `Rejected transaction ${id}`, 
        timestamp: new Date().toISOString() 
      }]);
      onToast('Transaction rejected', 'success');
    } catch (error) {
      onToast('Failed to reject', 'error');
    } finally {
      setProcessingId(null);
    }
  };
  
  return (
    <div className="min-h-screen pb-24">
      <TopBar title="Admin Panel" />
      
      <div className="px-4 py-6 space-y-6 max-w-lg mx-auto">
        {/* Pending Approvals */}
        <section>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Pending Approvals
          </h3>
          
          {isLoading ? (
            <div className="space-y-3">
              {[1, 2].map(i => (
                <div key={i} className="h-24 shimmer rounded-2xl" />
              ))}
            </div>
          ) : approvals.filter(a => a.status === 'pending').length === 0 ? (
            <div className="text-center py-12 text-muted-foreground bg-card rounded-2xl">
              <Shield className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No pending approvals</p>
            </div>
          ) : (
            <div className="space-y-3">
              {approvals.filter(a => a.status === 'pending').map((approval) => (
                <motion.div
                  key={approval.id}
                  layout
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="bg-card rounded-2xl p-4 shadow-card"
                >
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "w-10 h-10 rounded-xl flex items-center justify-center",
                        approval.type === 'deposit' 
                          ? "bg-success/10 text-success" 
                          : "bg-amber-500/10 text-amber-500"
                      )}>
                        {approval.type === 'deposit' 
                          ? <ArrowDownToLine className="w-5 h-5" />
                          : <ArrowUpFromLine className="w-5 h-5" />
                        }
                      </div>
                      <div>
                        <p className="font-semibold capitalize">{approval.type}</p>
                        <p className="text-sm text-muted-foreground">
                          User: {approval.userId}
                        </p>
                      </div>
                    </div>
                    <p className="font-bold text-lg tabular-nums">
                      ${approval.amount.toLocaleString()}
                    </p>
                  </div>
                  
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="flex-1 rounded-xl bg-success hover:bg-success/90"
                      disabled={processingId === approval.id}
                      onClick={() => handleApprove(approval.id)}
                    >
                      <Check className="w-4 h-4 mr-1" />
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 rounded-xl text-destructive hover:bg-destructive/10"
                      disabled={processingId === approval.id}
                      onClick={() => handleReject(approval.id)}
                    >
                      <X className="w-4 h-4 mr-1" />
                      Reject
                    </Button>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </section>
        
        {/* Processed Transactions */}
        <section>
          <h3 className="font-semibold mb-3">Processed</h3>
          <div className="space-y-2">
            {approvals.filter(a => a.status !== 'pending').map((approval) => (
              <div
                key={approval.id}
                className="flex items-center justify-between p-3 bg-card rounded-xl"
              >
                <div className="flex items-center gap-2">
                  <span className="font-medium capitalize">{approval.type}</span>
                  <span className="text-muted-foreground">
                    ${approval.amount.toLocaleString()}
                  </span>
                </div>
                <VaultBadge 
                  variant={approval.status === 'approved' ? 'success' : 'danger'}
                  size="sm"
                >
                  {approval.status}
                </VaultBadge>
              </div>
            ))}
          </div>
        </section>
        
        {/* Audit Log */}
        {auditLog.length > 0 && (
          <section>
            <h3 className="font-semibold mb-3">Audit Log</h3>
            <div className="bg-card rounded-2xl p-4 space-y-2">
              {auditLog.map((entry, i) => (
                <div key={i} className="flex items-center justify-between text-sm">
                  <span>{entry.action}</span>
                  <span className="text-muted-foreground">
                    {new Date(entry.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
