import jsPDF from 'jspdf';
import { format } from 'date-fns';

interface ExportTransaction {
  id: string;
  type: string;
  amount: number;
  token: string;
  status: string;
  created_at: string;
  fee?: number;
  external_txid?: string;
}

export function exportToCSV(transactions: ExportTransaction[], filename = 'transactions') {
  const headers = ['Date', 'Type', 'Token', 'Amount', 'Fee', 'Status', 'Transaction ID'];
  const rows = transactions.map(tx => [
    format(new Date(tx.created_at), 'yyyy-MM-dd HH:mm:ss'),
    tx.type,
    tx.token,
    tx.amount.toString(),
    (tx.fee || 0).toString(),
    tx.status,
    tx.external_txid || tx.id,
  ]);

  const csvContent = [headers, ...rows]
    .map(row => row.map(cell => `"${cell}"`).join(','))
    .join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = `${filename}_${format(new Date(), 'yyyy-MM-dd')}.csv`;
  link.click();
  URL.revokeObjectURL(link.href);
}

export function exportToPDF(transactions: ExportTransaction[], filename = 'transactions') {
  const doc = new jsPDF();
  
  // Header
  doc.setFontSize(18);
  doc.setFont('helvetica', 'bold');
  doc.text('Crypto Pope — Transaction History', 14, 20);
  
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text(`Generated: ${format(new Date(), 'MMMM d, yyyy HH:mm')}`, 14, 28);
  doc.text(`Total Transactions: ${transactions.length}`, 14, 34);

  // Table header
  const startY = 44;
  const colWidths = [35, 22, 18, 30, 18, 22, 45];
  const headers = ['Date', 'Type', 'Token', 'Amount', 'Fee', 'Status', 'TX ID'];
  
  doc.setFillColor(30, 30, 40);
  doc.rect(14, startY - 4, 182, 8, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(8);
  doc.setFont('helvetica', 'bold');
  
  let x = 14;
  headers.forEach((h, i) => {
    doc.text(h, x + 1, startY);
    x += colWidths[i];
  });

  // Rows
  doc.setTextColor(0, 0, 0);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7);
  
  let y = startY + 8;
  transactions.forEach((tx, index) => {
    if (y > 280) {
      doc.addPage();
      y = 20;
    }

    if (index % 2 === 0) {
      doc.setFillColor(245, 245, 248);
      doc.rect(14, y - 4, 182, 7, 'F');
    }

    x = 14;
    const row = [
      format(new Date(tx.created_at), 'MMM d, yyyy'),
      tx.type,
      tx.token,
      tx.amount.toLocaleString(undefined, { maximumFractionDigits: 8 }),
      (tx.fee || 0).toString(),
      tx.status,
      (tx.external_txid || tx.id).slice(0, 16) + '...',
    ];

    row.forEach((cell, i) => {
      doc.text(cell, x + 1, y);
      x += colWidths[i];
    });

    y += 7;
  });

  // Footer
  doc.setFontSize(8);
  doc.setTextColor(128, 128, 128);
  doc.text('This document is for informational purposes only. Please consult a tax professional.', 14, 290);

  doc.save(`${filename}_${format(new Date(), 'yyyy-MM-dd')}.pdf`);
}
