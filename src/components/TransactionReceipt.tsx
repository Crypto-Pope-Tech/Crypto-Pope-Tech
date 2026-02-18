import { useRef } from 'react';
import { format } from 'date-fns';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { Download, Share2, Copy, Check, X, Clock, ArrowUpRight, ArrowDownLeft, Repeat } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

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

interface TransactionReceiptProps {
  transaction: Transaction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function TransactionReceipt({ transaction, open, onOpenChange }: TransactionReceiptProps) {
  const receiptRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  const typeConfig = {
    deposit: { icon: ArrowDownLeft, label: 'Deposit', color: 'text-success' },
    withdrawal: { icon: ArrowUpRight, label: 'Withdrawal', color: 'text-destructive' },
    trade: { icon: Repeat, label: 'Trade', color: 'text-primary' },
    transfer: { icon: ArrowUpRight, label: 'Transfer', color: 'text-warning' },
    send: { icon: ArrowUpRight, label: 'Send', color: 'text-destructive' },
    receive: { icon: ArrowDownLeft, label: 'Receive', color: 'text-success' },
  };

  const statusConfig = {
    pending: { icon: Clock, label: 'Pending', variant: 'outline' as const },
    processing: { icon: Clock, label: 'Processing', variant: 'secondary' as const },
    completed: { icon: Check, label: 'Completed', variant: 'default' as const },
    failed: { icon: X, label: 'Failed', variant: 'destructive' as const },
    cancelled: { icon: X, label: 'Cancelled', variant: 'outline' as const },
  };

  const TypeIcon = typeConfig[transaction.type]?.icon || ArrowUpRight;
  const StatusIcon = statusConfig[transaction.status]?.icon || Clock;

  const handleDownloadPDF = async () => {
    try {
      const html2canvas = (await import('html2canvas')).default;
      const jsPDF = (await import('jspdf')).default;

      if (!receiptRef.current) return;

      const canvas = await html2canvas(receiptRef.current, {
        scale: 2,
        backgroundColor: '#1a1a1a',
      });

      const imgData = canvas.toDataURL('image/png');
      const pdf = new jsPDF('p', 'mm', 'a4');
      const imgWidth = 190;
      const imgHeight = (canvas.height * imgWidth) / canvas.width;

      pdf.addImage(imgData, 'PNG', 10, 10, imgWidth, imgHeight);
      pdf.save(`cryptopope-receipt-${transaction.id.slice(0, 8)}.pdf`);

      toast({
        title: 'Receipt Downloaded',
        description: 'PDF saved successfully',
      });
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast({
        title: 'Download Failed',
        description: 'Could not generate PDF',
        variant: 'destructive',
      });
    }
  };

  const handleShare = async () => {
    const shareData = {
      title: 'Crypto Pope Transaction Receipt',
      text: `Transaction ${transaction.id.slice(0, 8)} - ${transaction.amount} ${transaction.token}`,
      url: `${window.location.origin}/transaction/${transaction.id}`,
    };

    if (navigator.share) {
      try {
        await navigator.share(shareData);
      } catch (error) {
        if ((error as Error).name !== 'AbortError') {
          console.error('Error sharing:', error);
        }
      }
    } else {
      await navigator.clipboard.writeText(shareData.url);
      toast({
        title: 'Link Copied',
        description: 'Transaction link copied to clipboard',
      });
    }
  };

  const handleCopyId = async () => {
    await navigator.clipboard.writeText(transaction.id);
    toast({
      title: 'Copied',
      description: 'Transaction ID copied to clipboard',
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Transaction Receipt</DialogTitle>
        </DialogHeader>

        <div ref={receiptRef} className="p-4 bg-card rounded-lg">
          {/* Header */}
          <div className="text-center pb-4 border-b border-border">
            <div className="flex justify-center mb-3">
              <div className={cn(
                "w-14 h-14 rounded-full flex items-center justify-center",
                transaction.status === 'completed' ? 'bg-success/10' : 'bg-muted'
              )}>
                <TypeIcon className={cn("w-7 h-7", typeConfig[transaction.type]?.color)} />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-foreground">
              {transaction.type === 'send' || transaction.type === 'withdrawal' ? '-' : '+'}
              {transaction.amount.toLocaleString()} {transaction.token}
            </h3>
            <Badge variant={statusConfig[transaction.status]?.variant} className="mt-2">
              <StatusIcon className="w-3 h-3 mr-1" />
              {statusConfig[transaction.status]?.label}
            </Badge>
          </div>

          {/* Details */}
          <div className="py-4 space-y-3">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Type</span>
              <span className="font-medium">{typeConfig[transaction.type]?.label}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Date</span>
              <span className="font-medium">
                {format(new Date(transaction.created_at), 'MMM d, yyyy h:mm a')}
              </span>
            </div>
            {transaction.fee && transaction.fee > 0 && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">Network Fee</span>
                <span className="font-medium">{transaction.fee} {transaction.token}</span>
              </div>
            )}
            <div className="flex justify-between text-sm items-center">
              <span className="text-muted-foreground">Transaction ID</span>
              <button
                onClick={handleCopyId}
                className="flex items-center gap-1 font-mono text-xs hover:text-primary transition-colors"
              >
                {transaction.id.slice(0, 8)}...
                <Copy className="w-3 h-3" />
              </button>
            </div>
            {transaction.external_txid && (
              <div className="flex justify-between text-sm">
                <span className="text-muted-foreground">External TX</span>
                <span className="font-mono text-xs">{transaction.external_txid.slice(0, 12)}...</span>
              </div>
            )}
          </div>

          {/* QR Code */}
          <div className="flex justify-center py-4 border-t border-border">
            <QRCodeSVG
              value={`cryptopope://tx/${transaction.id}`}
              size={100}
              level="M"
              bgColor="transparent"
              fgColor="currentColor"
              className="text-foreground"
            />
          </div>

          {/* Footer */}
          <div className="text-center text-xs text-muted-foreground pt-2 border-t border-border">
            <p>Crypto Pope · Secure Crypto Trading</p>
            <p className="mt-1">Scan QR code to verify transaction</p>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2 pt-2">
          <Button variant="outline" className="flex-1" onClick={handleDownloadPDF}>
            <Download className="w-4 h-4 mr-2" />
            Download PDF
          </Button>
          <Button variant="outline" className="flex-1" onClick={handleShare}>
            <Share2 className="w-4 h-4 mr-2" />
            Share
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
