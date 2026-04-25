import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { TrendingUp, TrendingDown, Wallet, Hash, Upload } from 'lucide-react';
import { useTransactionStore } from '@/stores/transactionStore';
import { SummaryCard } from './SummaryCard';
import { MonthlyTrendChart } from './MonthlyTrendChart';
import { CategoryPieChart } from './CategoryPieChart';
import { TopSubcategoriesChart } from './TopSubcategoriesChart';
import { ErrorBoundary } from '@/components/shared/ErrorBoundary';
import { Button } from '@/components/ui/button';

export function DashboardPage() {
  const store = useTransactionStore();
  const transactions = store.transactions;
  const hasData = transactions.length > 0;

  const totalIncome = useMemo(() => store.totalIncome(), [transactions]);
  const totalExpenses = useMemo(() => store.totalExpenses(), [transactions]);
  const netBalance = useMemo(() => store.netBalance(), [transactions]);
  const categoryData = useMemo(() => store.transactionsByCategory(), [transactions]);
  const subcategoryData = useMemo(() => store.topSubcategories(5), [transactions]);
  const trendData = useMemo(() => store.monthlyTrend(), [transactions]);

  const summaryTrends = useMemo(() => {
    if (trendData.length < 2) return { income: undefined, expenses: undefined };
    const prev = trendData[trendData.length - 2];
    const curr = trendData[trendData.length - 1];
    const income =
      prev.income === 0 ? undefined : ((curr.income - prev.income) / prev.income) * 100;
    const expenses =
      prev.expenses === 0 ? undefined : ((curr.expenses - prev.expenses) / prev.expenses) * 100;
    return { income, expenses };
  }, [trendData]);

  const netBalanceVariant = netBalance < 0 ? 'red' : 'blue';

  const navigate = useNavigate();

  if (!hasData) {
    return (
      <div className="flex flex-col items-center justify-center gap-6 py-24 text-center">
        <div className="rounded-full bg-muted p-6">
          <Upload className="h-12 w-12 text-muted-foreground" />
        </div>
        <div>
          <h2 className="text-xl font-semibold">No data yet</h2>
          <p className="mt-1 text-muted-foreground max-w-sm">
            Upload your Excel transaction file to see your financial summary and charts.
          </p>
        </div>
        <Button onClick={() => navigate('/transactions')}>
          <Upload className="h-4 w-4 mr-2" />
          Upload Transactions
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="mt-1 text-sm text-muted-foreground">Your financial overview at a glance</p>
      </div>

      {/* Summary cards */}
      <section>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Overview
        </h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <SummaryCard
            label="Total Income"
            value={totalIncome}
            icon={TrendingUp}
            variant="green"
            trend={summaryTrends.income}
          />
          <SummaryCard
            label="Total Expenses"
            value={totalExpenses}
            icon={TrendingDown}
            variant="red"
            trend={summaryTrends.expenses}
          />
          <SummaryCard
            label="Net Balance"
            value={netBalance}
            icon={Wallet}
            variant={netBalanceVariant}
          />
          <SummaryCard
            label="Total Transactions"
            value={transactions.length}
            icon={Hash}
            variant="neutral"
            isCurrency={false}
          />
        </div>
      </section>

      {/* Charts */}
      <section>
        <h2 className="mb-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Trends &amp; Breakdown
        </h2>
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <ErrorBoundary>
            <MonthlyTrendChart data={trendData} />
          </ErrorBoundary>
          <ErrorBoundary>
            <CategoryPieChart data={categoryData} />
          </ErrorBoundary>
        </div>
      </section>

      <ErrorBoundary>
        <TopSubcategoriesChart data={subcategoryData} />
      </ErrorBoundary>
    </div>
  );
}
