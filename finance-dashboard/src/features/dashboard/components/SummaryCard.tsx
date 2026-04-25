import { TrendingUp, TrendingDown } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { formatCurrency } from '@/lib/formatters';

interface SummaryCardProps {
  label: string;
  value: number | string;
  icon: LucideIcon;
  variant?: 'green' | 'red' | 'blue' | 'neutral';
  isCurrency?: boolean;
  loading?: boolean;
  trend?: number;
  trendLabel?: string;
}

const accentBorderStyles = {
  green:   'border-t-2 border-t-green-500',
  red:     'border-t-2 border-t-red-500',
  blue:    'border-t-2 border-t-blue-500',
  neutral: 'border-t-2 border-t-border',
};

const iconBgStyles = {
  green:   'bg-green-100 dark:bg-green-900/30',
  red:     'bg-red-100 dark:bg-red-900/30',
  blue:    'bg-blue-100 dark:bg-blue-900/30',
  neutral: 'bg-muted',
};

const iconTextStyles = {
  green:   'text-green-600 dark:text-green-400',
  red:     'text-red-600 dark:text-red-400',
  blue:    'text-blue-600 dark:text-blue-400',
  neutral: 'text-muted-foreground',
};

export function SummaryCard({
  label,
  value,
  icon: Icon,
  variant = 'neutral',
  isCurrency = true,
  loading = false,
  trend,
  trendLabel = 'vs last month',
}: SummaryCardProps) {
  const displayValue =
    typeof value === 'number' && isCurrency ? formatCurrency(value) : String(value);

  const hasTrend = trend !== undefined;
  const trendDir = hasTrend ? (trend > 0 ? 'positive' : trend < 0 ? 'negative' : 'neutral') : 'neutral';
  const TrendIcon = hasTrend && trend >= 0 ? TrendingUp : TrendingDown;
  const trendFormatted = hasTrend ? `${trend > 0 ? '+' : ''}${trend.toFixed(1)}%` : null;

  const trendTextStyles = {
    positive: 'text-green-600 dark:text-green-400',
    negative: 'text-red-600 dark:text-red-400',
    neutral:  'text-muted-foreground',
  };

  return (
    <Card className={cn('relative overflow-hidden', accentBorderStyles[variant])}>
      <CardContent className="p-6">
        {/* Icon — top-right */}
        <div className={cn('absolute top-4 right-4 rounded-xl p-3', iconBgStyles[variant])}>
          <Icon className={cn('h-5 w-5', iconTextStyles[variant])} />
        </div>

        {/* Label */}
        <p className="text-sm text-muted-foreground pr-16">{label}</p>

        {/* Value */}
        {loading ? (
          <Skeleton className="h-8 w-36 mt-2" />
        ) : (
          <p className="mt-2 text-3xl font-bold tracking-tight truncate pr-16">
            {displayValue}
          </p>
        )}

        {/* Trend indicator */}
        {hasTrend && !loading && (
          <div className={cn('mt-3 flex items-center gap-1 text-xs font-medium', trendTextStyles[trendDir])}>
            <TrendIcon className="h-3.5 w-3.5" />
            <span>{trendFormatted}</span>
            <span className="text-muted-foreground font-normal">{trendLabel}</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
