import { useState } from 'react';
import { PieChart, Pie, Cell, Tooltip, Legend, ResponsiveContainer, Label } from 'recharts';
import type { LegendProps } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { formatCurrency } from '@/lib/formatters';
import type { CategorySummary } from '@/stores/transactionStore';

const COLORS = [
  '#3b82f6', // blue-500
  '#10b981', // emerald-500
  '#f59e0b', // amber-500
  '#ef4444', // red-500
  '#8b5cf6', // violet-500
  '#06b6d4', // cyan-500
  '#f97316', // orange-500
  '#ec4899', // pink-500
  '#84cc16', // lime-500
  '#6366f1', // indigo-500
];

interface Props {
  data: CategorySummary[];
  loading?: boolean;
}

type LegendPayloadItem = {
  value: string;
  color: string;
  payload?: { total?: number };
};

function renderPieLegend(props: LegendProps & { payload?: LegendPayloadItem[] }) {
  const { payload } = props;
  if (!payload) return null;
  const total = payload.reduce((s, e) => s + (e.payload?.total ?? 0), 0);
  return (
    <ul className="mt-2 grid grid-cols-2 gap-x-4 gap-y-1.5 px-2">
      {payload.map((entry, i) => {
        const pct = total > 0 ? (((entry.payload?.total ?? 0) / total) * 100).toFixed(1) : '0.0';
        return (
          <li key={i} className="flex items-center gap-1.5 min-w-0">
            <span
              className="inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
              style={{ backgroundColor: entry.color }}
            />
            <span className="truncate text-xs text-muted-foreground" title={entry.value}>
              {entry.value}
            </span>
            <span className="ml-auto text-xs font-semibold text-foreground shrink-0">
              {pct}%
            </span>
          </li>
        );
      })}
    </ul>
  );
}

export function CategoryPieChart({ data, loading }: Props) {
  const [activeIndex, setActiveIndex] = useState<number | undefined>(undefined);

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Expense Breakdown</CardTitle>
        </CardHeader>
        <CardContent>
          <Skeleton className="h-64 w-full" />
        </CardContent>
      </Card>
    );
  }

  const total = data.reduce((s, d) => s + d.total, 0);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Expense Breakdown</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={280}>
          <PieChart>
            <Pie
              {...({
                data,
                dataKey: 'total',
                nameKey: 'category',
                cx: '50%',
                cy: '45%',
                outerRadius: 85,
                innerRadius: 52,
                paddingAngle: 2,
                activeIndex,
                activeShape: { outerRadius: 96 },
                onMouseEnter: (_: unknown, index: number) => setActiveIndex(index),
                onMouseLeave: () => setActiveIndex(undefined),
              } as object)}
            >
              {data.map((_, i) => (
                <Cell key={i} fill={COLORS[i % COLORS.length]} />
              ))}
              <Label
                value="Total"
                position="center"
                dy={-10}
                style={{ fontSize: '11px', fill: 'hsl(var(--muted-foreground))' }}
              />
              <Label
                value={formatCurrency(total)}
                position="center"
                dy={10}
                style={{ fontSize: '12px', fontWeight: 700, fill: 'hsl(var(--foreground))' }}
              />
            </Pie>
            <Tooltip
              formatter={(value, name) => [
                typeof value === 'number' ? formatCurrency(value) : String(value),
                name,
              ]}
              contentStyle={{
                backgroundColor: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                color: 'hsl(var(--foreground))',
                boxShadow: '0 4px 12px rgba(0,0,0,0.08)',
                padding: '8px 12px',
              }}
            />
            <Legend content={renderPieLegend as (props: LegendProps) => React.ReactElement | null} />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}
