import { useState, useMemo } from 'react';
import { ArrowUpDown, Trash2, Download } from 'lucide-react';
import type { Transaction } from '@/types';
import { useTransactionStore } from '@/stores/transactionStore';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { cn } from '@/lib/utils';
import { formatCurrency, formatDate } from '@/lib/formatters';

type SortKey = 'date' | 'amount' | 'category';
type SortDir = 'asc' | 'desc';

const PAGE_SIZE = 20;

interface Props {
  transactions: Transaction[];
}

export function TransactionTable({ transactions }: Props) {
  const deleteTransactions = useTransactionStore((s) => s.deleteTransactions);
  const [sortKey, setSortKey] = useState<SortKey>('date');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirmOpen, setConfirmOpen] = useState(false);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else { setSortKey(key); setSortDir('asc'); }
    setPage(1);
  }

  const sorted = useMemo(() => {
    return [...transactions].sort((a, b) => {
      let cmp = 0;
      if (sortKey === 'date') cmp = new Date(a.date).getTime() - new Date(b.date).getTime();
      else if (sortKey === 'amount') cmp = a.amount - b.amount;
      else if (sortKey === 'category') cmp = a.category.localeCompare(b.category);
      return sortDir === 'asc' ? cmp : -cmp;
    });
  }, [transactions, sortKey, sortDir]);

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paginated = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  function toggleAll() {
    if (selected.size === paginated.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(paginated.map((t) => t.id)));
    }
  }

  function toggleOne(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  }

  function handleDeleteSelected() {
    deleteTransactions(Array.from(selected));
    setSelected(new Set());
    setConfirmOpen(false);
    setPage(1);
  }

  function exportCSV() {
    const headers = ['Date', 'Account', 'Category', 'Subcategory', 'Note', 'Amount', 'Type', 'Currency'];
    const rows = sorted.map((t) => [
      formatDate(new Date(t.date)),
      t.account,
      t.category,
      t.subcategory,
      `"${t.note.replace(/"/g, '""')}"`,
      t.amount,
      t.type,
      t.currency,
    ]);
    const csv = [headers, ...rows].map((r) => r.join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'transactions.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  function SortButton({ col, label }: { col: SortKey; label: string }) {
    return (
      <button
        onClick={() => handleSort(col)}
        className="flex items-center gap-1 hover:text-foreground"
        aria-label={`Sort by ${label}`}
      >
        {label}
        <ArrowUpDown className={cn('h-3 w-3', sortKey === col ? 'text-primary' : 'text-muted-foreground')} />
      </button>
    );
  }

  return (
    <>
      {/* Toolbar */}
      <div className="flex items-center gap-2 flex-wrap">
        {selected.size > 0 && (
          <Button
            variant="destructive"
            size="sm"
            onClick={() => setConfirmOpen(true)}
          >
            <Trash2 className="h-4 w-4 mr-1" />
            Delete {selected.size} selected
          </Button>
        )}
        <Button variant="outline" size="sm" className="ml-auto" onClick={exportCSV}>
          <Download className="h-4 w-4 mr-1" />
          Export CSV
        </Button>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-md border">
        <table className="w-full text-sm">
          <thead className="bg-muted/50">
            <tr>
              <th className="w-10 px-3 py-3 text-left">
                <input
                  type="checkbox"
                  checked={selected.size === paginated.length && paginated.length > 0}
                  onChange={toggleAll}
                  aria-label="Select all"
                  className="rounded"
                />
              </th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">
                <SortButton col="date" label="Date" />
              </th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">Account</th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">
                <SortButton col="category" label="Category" />
              </th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">Subcategory</th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">Note</th>
              <th className="px-3 py-3 text-right text-muted-foreground font-medium">
                <SortButton col="amount" label="Amount" />
              </th>
              <th className="px-3 py-3 text-left text-muted-foreground font-medium">Type</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {paginated.map((t) => (
              <tr key={t.id} className="hover:bg-muted/30 transition-colors">
                <td className="px-3 py-3">
                  <input
                    type="checkbox"
                    checked={selected.has(t.id)}
                    onChange={() => toggleOne(t.id)}
                    aria-label={`Select transaction ${t.id}`}
                    className="rounded"
                  />
                </td>
                <td className="px-3 py-3 whitespace-nowrap text-muted-foreground">
                  {formatDate(new Date(t.date))}
                </td>
                <td className="px-3 py-3">{t.account}</td>
                <td className="px-3 py-3">{t.category}</td>
                <td className="px-3 py-3 text-muted-foreground">{t.subcategory}</td>
                <td className="px-3 py-3 max-w-[200px] truncate text-muted-foreground" title={t.note}>
                  {t.note}
                </td>
                <td className={cn(
                  'px-3 py-3 text-right font-medium tabular-nums',
                  t.type === 'income' ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'
                )}>
                  {t.type === 'income' ? '+' : '-'}{formatCurrency(t.amount)}
                </td>
                <td className="px-3 py-3">
                  <Badge variant={t.type === 'income' ? 'success' : 'danger'}>
                    {t.type}
                  </Badge>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-between text-sm text-muted-foreground">
        <span>
          {sorted.length === 0
            ? 'No results'
            : `Showing ${(page - 1) * PAGE_SIZE + 1}–${Math.min(page * PAGE_SIZE, sorted.length)} of ${sorted.length}`}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      </div>

      {/* Confirm delete dialog */}
      <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <DialogContent onClose={() => setConfirmOpen(false)}>
          <DialogHeader>
            <DialogTitle>Delete transactions?</DialogTitle>
            <DialogDescription>
              This will permanently delete {selected.size} selected transaction(s). This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-4">
            <Button variant="outline" onClick={() => setConfirmOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDeleteSelected}>Delete</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
