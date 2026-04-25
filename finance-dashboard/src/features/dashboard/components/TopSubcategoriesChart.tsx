import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  LabelList,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/formatters';
import type { SubcategorySummary } from '@/stores/transactionStore';

interface Props {
  data: SubcategorySummary[];
  loading?: boolean;
}

export function TopSubcategoriesChart({ data, loading }: Props) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Top 5 Subcategories</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Top 5 Subcategories</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 4, right: 60, left: 8, bottom: 4 }}
          >
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis
              type="number"
              tickFormatter={(v: number) =>
                new Intl.NumberFormat('en-IN', { notation: 'compact', currency: 'INR' }).format(v)
              }
              tick={{ fontSize: 12 }}
            />
            <YAxis
              type="category"
              dataKey="subcategory"
              width={120}
              tick={{ fontSize: 11 }}
            />
            <Tooltip
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.5 }}
              formatter={(value, _name) => [
                typeof value === 'number' ? formatCurrency(value) : String(value),
                'Spending',
              ]}
              labelStyle={{ fontWeight: 600 }}
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--foreground))',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                padding: '8px 12px',
              }}
            />
            <Bar
              dataKey="total"
              name="Amount"
              fill="hsl(var(--primary))"
              radius={[0, 4, 4, 0]}
              isAnimationActive={true}
              animationDuration={700}
              animationEasing="ease-out"
            >
              <LabelList
                dataKey="total"
                position="right"
                formatter={(v: unknown) =>
                  typeof v === 'number'
                    ? new Intl.NumberFormat('en-IN', { notation: 'compact' }).format(v)
                    : String(v)
                }
                style={{ fontSize: '11px', fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
              />
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
