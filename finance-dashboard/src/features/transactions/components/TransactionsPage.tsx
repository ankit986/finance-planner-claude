import { useMemo, useState } from 'react';
import { useTransactionStore } from '@/stores/transactionStore';
import { UploadZone } from './UploadZone';
import { TransactionTable } from './TransactionTable';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { Trash2, Search } from 'lucide-react';
import type { TransactionType } from '@/types';

type TypeFilter = 'all' | TransactionType;

export function TransactionsPage() {
  const { transactions, clearAll } = useTransactionStore();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [clearOpen, setClearOpen] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set(transactions.map((t) => t.category));
    return Array.from(cats).sort();
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter((t) => {
      if (typeFilter !== 'all' && t.type !== typeFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      if (startDate) {
        const start = new Date(startDate);
        if (new Date(t.date) < start) return false;
      }
      if (endDate) {
        const end = new Date(endDate);
        end.setHours(23, 59, 59, 999);
        if (new Date(t.date) > end) return false;
      }
      if (search) {
        const q = search.toLowerCase();
        return (
          t.note.toLowerCase().includes(q) ||
          t.subcategory.toLowerCase().includes(q) ||
          t.account.toLowerCase().includes(q) ||
          t.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [transactions, typeFilter, categoryFilter, startDate, endDate, search]);

  function handleClearAll() {
    clearAll();
    setClearOpen(false);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Transactions</h1>
        {transactions.length > 0 && (
          <Button variant="destructive" size="sm" onClick={() => setClearOpen(true)}>
            <Trash2 className="h-4 w-4 mr-1" />
            Clear all data
          </Button>
        )}
      </div>

      {/* Upload */}
      <Card>
        <CardHeader>
          <CardTitle>Import Transactions</CardTitle>
        </CardHeader>
        <CardContent>
          <ErrorBoundary>
            <UploadZone />
          </ErrorBoundary>
        </CardContent>
      </Card>

      {/* Filters */}
      {transactions.length > 0 && (
        <Card>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
              <div className="relative lg:col-span-2">
                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search note, subcategory, account…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                  aria-label="Search transactions"
                />
              </div>
              <Select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {categories.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </Select>
              <Select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                aria-label="Filter by type"
              >
                <option value="all">All types</option>
                <option value="income">Income</option>
                <option value="expense">Expense</option>
              </Select>
              <div className="flex gap-2">
                <Input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  aria-label="Start date"
                />
                <Input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  aria-label="End date"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Table */}
      {transactions.length > 0 ? (
        <ErrorBoundary>
          <div className="space-y-3">
            <TransactionTable transactions={filtered} />
          </div>
        </ErrorBoundary>
      ) : (
        <div className="text-center py-12 text-muted-foreground">
          No transactions yet. Upload a file above to get started.
        </div>
      )}

      {/* Clear all confirmation */}
      <Dialog open={clearOpen} onOpenChange={setClearOpen}>
        <DialogContent onClose={() => setClearOpen(false)}>
          <DialogHeader>
            <DialogTitle>Clear all data?</DialogTitle>
            <DialogDescription>
              This will permanently delete all {transactions.length} transaction(s) from local storage.
              This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 mt-4">
            <Button variant="outline" onClick={() => setClearOpen(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleClearAll}>Clear all</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
