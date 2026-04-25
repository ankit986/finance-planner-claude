import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/formatters';
import type { MonthlyTrendPoint } from '@/stores/transactionStore';

interface Props {
  data: MonthlyTrendPoint[];
  loading?: boolean;
}

interface LegendEntry {
  color?: string;
  value?: string;
}

function renderCustomLegend(props: { payload?: LegendEntry[] }) {
  const { payload } = props;
  if (!payload) return null;
  return (
    <div className="flex items-center justify-center gap-6 pt-2">
      {payload.map((entry, i) => (
        <div key={i} className="flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: entry.color }}
          />
          <span className="text-xs text-muted-foreground font-medium">{entry.value}</span>
        </div>
      ))}
    </div>
  );
}

export function MonthlyTrendChart({ data, loading }: Props) {
  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Monthly Trend</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  const hasReferenceLine = data.some((d) => d.income > 0 && d.expenses > 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Monthly Trend</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={data} margin={{ top: 4, right: 8, left: 8, bottom: 4 }} barCategoryGap="30%">
            <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
            <XAxis dataKey="month" tick={{ fontSize: 12 }} />
            <YAxis
              tickFormatter={(v: number) =>
                new Intl.NumberFormat('en-IN', { notation: 'compact', currency: 'INR' }).format(v)
              }
              tick={{ fontSize: 12 }}
            />
            <Tooltip
              cursor={{ fill: 'hsl(var(--muted))', opacity: 0.5 }}
              formatter={(value, name) =>
                typeof value === 'number'
                  ? [formatCurrency(value), name]
                  : [String(value), name]
              }
              labelFormatter={(label) => `Month: ${label}`}
              labelStyle={{ fontWeight: 600, marginBottom: 4 }}
              itemStyle={{ color: 'hsl(var(--foreground))' }}
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--foreground))',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                padding: '8px 12px',
              }}
            />
            <Legend content={renderCustomLegend as (props: object) => React.ReactElement} />
            {hasReferenceLine && (
              <ReferenceLine
                y={0}
                stroke="hsl(var(--border))"
                strokeWidth={1.5}
                strokeDasharray="4 4"
              />
            )}
            <Bar
              dataKey="income"
              name="Income"
              fill="#22c55e"
              radius={[4, 4, 0, 0]}
              isAnimationActive={true}
              animationDuration={600}
              animationEasing="ease-out"
            />
            <Bar
              dataKey="expenses"
              name="Expenses"
              fill="#ef4444"
              radius={[4, 4, 0, 0]}
              isAnimationActive={true}
              animationDuration={800}
              animationEasing="ease-out"
            />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
