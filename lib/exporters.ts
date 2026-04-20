import { Expense, Category, CATEGORY_COLORS } from './types';
import { formatCurrency, formatDate } from './utils';

export type ExportFormat = 'csv' | 'json' | 'pdf';

export interface ExportOptions {
  format: ExportFormat;
  filename: string;
  dateFrom: string;
  dateTo: string;
  categories: Category[];
}

export function filterForExport(expenses: Expense[], options: Pick<ExportOptions, 'dateFrom' | 'dateTo' | 'categories'>): Expense[] {
  return expenses.filter((e) => {
    if (options.categories.length > 0 && !options.categories.includes(e.category)) return false;
    if (options.dateFrom && e.date < options.dateFrom) return false;
    if (options.dateTo && e.date > options.dateTo) return false;
    return true;
  });
}

export function exportCSV(expenses: Expense[], filename: string): void {
  const headers = ['Date', 'Description', 'Category', 'Amount (USD)'];
  const rows = expenses.map((e) => [
    e.date,
    `"${e.description.replace(/"/g, '""')}"`,
    e.category,
    e.amount.toFixed(2),
  ]);
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  rows.push(['', '', 'TOTAL', total.toFixed(2)]);

  const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
  downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8;' }), `${filename}.csv`);
}

export function exportJSON(expenses: Expense[], filename: string): void {
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const payload = {
    exported_at: new Date().toISOString(),
    record_count: expenses.length,
    total_amount: parseFloat(total.toFixed(2)),
    expenses: expenses.map(({ id: _id, createdAt: _c, ...rest }) => rest),
  };
  downloadBlob(
    new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' }),
    `${filename}.json`
  );
}

export async function exportPDF(expenses: Expense[], filename: string): Promise<void> {
  const { default: jsPDF } = await import('jspdf');
  const { default: autoTable } = await import('jspdf-autotable');

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

  // Header bar
  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, 210, 28, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFontSize(20);
  doc.setFont('helvetica', 'bold');
  doc.text('ExpenseFlow', 14, 12);
  doc.setFontSize(10);
  doc.setFont('helvetica', 'normal');
  doc.text('Expense Report', 14, 20);
  doc.text(`Generated: ${new Date().toLocaleDateString('en-US', { dateStyle: 'long' })}`, 210 - 14, 20, { align: 'right' });

  // Summary row
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory: Record<string, number> = {};
  expenses.forEach((e) => { byCategory[e.category] = (byCategory[e.category] || 0) + e.amount; });
  const topCat = Object.entries(byCategory).sort(([, a], [, b]) => b - a)[0];

  doc.setTextColor(30, 30, 30);
  doc.setFillColor(248, 249, 250);
  doc.rect(0, 30, 210, 22, 'F');

  const summaryItems = [
    { label: 'Total Records', value: expenses.length.toString() },
    { label: 'Total Amount', value: formatCurrency(total) },
    { label: 'Top Category', value: topCat ? topCat[0] : '—' },
    { label: 'Avg per Record', value: expenses.length ? formatCurrency(total / expenses.length) : '$0.00' },
  ];

  summaryItems.forEach((item, i) => {
    const x = 14 + i * 46;
    doc.setFontSize(7);
    doc.setTextColor(120, 120, 120);
    doc.text(item.label.toUpperCase(), x, 37);
    doc.setFontSize(12);
    doc.setTextColor(30, 30, 30);
    doc.setFont('helvetica', 'bold');
    doc.text(item.value, x, 47);
    doc.setFont('helvetica', 'normal');
  });

  // Table
  const hexToRgb = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255] as [number, number, number];
  };

  autoTable(doc, {
    startY: 58,
    head: [['Date', 'Description', 'Category', 'Amount']],
    body: expenses.map((e) => [
      formatDate(e.date),
      e.description,
      e.category,
      formatCurrency(e.amount),
    ]),
    foot: [['', '', 'Total', formatCurrency(total)]],
    headStyles: { fillColor: [79, 70, 229], textColor: 255, fontStyle: 'bold', fontSize: 9 },
    footStyles: { fillColor: [243, 244, 246], textColor: [30, 30, 30], fontStyle: 'bold', fontSize: 9 },
    bodyStyles: { fontSize: 9, textColor: [50, 50, 50] },
    columnStyles: { 3: { halign: 'right' } },
    alternateRowStyles: { fillColor: [250, 250, 255] },
    didDrawCell: (data) => {
      if (data.section === 'body' && data.column.index === 2) {
        const cat = data.cell.text[0] as Category;
        const color = CATEGORY_COLORS[cat];
        if (color) {
          const [r, g, b] = hexToRgb(color);
          doc.setFillColor(r, g, b);
          doc.setTextColor(r, g, b);
        }
      }
    },
    margin: { left: 14, right: 14 },
    showFoot: 'lastPage',
  });

  // Footer on each page
  const pageCount = (doc as any).internal.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(160, 160, 160);
    doc.text(`Page ${i} of ${pageCount}`, 105, 290, { align: 'center' });
    doc.text('ExpenseFlow — Personal Finance Tracker', 14, 290);
  }

  doc.save(`${filename}.pdf`);
}

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
