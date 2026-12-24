import React from 'react';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { cn } from '@/lib/utils';
import {
  ANALYTICS_METRICS,
  ANALYTICS_METRIC_LABELS_ZH,
  type AnalyticsMetricKey,
  type AnalyticsMetricTotals,
} from '@shared/api.interface';
import { formatCount } from './analytics-format';
import { tr } from '@/lib/admin-i18n';

interface AnalyticsDeltaProps {
  delta: number | null;
}

const AnalyticsDelta: React.FC<AnalyticsDeltaProps> = ({ delta }) => {
  if (delta === null) {
    return <span className="tnum text-[11px] leading-none text-muted-foreground">—</span>;
  }
  if (delta === 0) {
    return <span className="tnum text-[11px] leading-none text-muted-foreground">0.0%</span>;
  }
  const isUp: boolean = delta > 0;
  return (
    <span
      className={cn(
        'tnum inline-flex items-center gap-0.5 text-[11px] font-medium leading-none',
        isUp ? 'text-success' : 'text-destructive',
      )}
    >
      {isUp ? (
        <ArrowUpRight className="size-3" aria-hidden="true" />
      ) : (
        <ArrowDownRight className="size-3" aria-hidden="true" />
      )}
      {Math.abs(delta).toFixed(1)}%
      <span className="sr-only">{tr('较上一周期')}{isUp ? tr('上升') : tr('下降')}</span>
    </span>
  );
};

interface AnalyticsMetricSelectorProps {
  current: AnalyticsMetricTotals;
  deltas: Record<AnalyticsMetricKey, number | null>;
  selected: AnalyticsMetricKey;
  onSelect: (metric: AnalyticsMetricKey) => void;
}

const AnalyticsMetricSelector: React.FC<AnalyticsMetricSelectorProps> = ({
  current,
  deltas,
  selected,
  onSelect,
}) => {
  return (
    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4" role="group" aria-label={tr("选择趋势指标")}>
      {ANALYTICS_METRICS.map((key: AnalyticsMetricKey) => {
        const isSelected: boolean = selected === key;
        return (
          <button
            key={key}
            type="button"
            aria-pressed={isSelected}
            onClick={() => onSelect(key)}
            className={cn(
              'flex flex-col items-start gap-1.5 rounded-lg border p-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
              isSelected
                ? 'border-primary bg-accent/70'
                : 'border-border bg-card hover:border-primary/40 hover:bg-accent/30',
            )}
          >
            <span
              className={cn(
                'text-[12px] leading-none',
                isSelected ? 'font-medium text-primary' : 'text-muted-foreground',
              )}
            >
              {ANALYTICS_METRIC_LABELS_ZH[key]}
            </span>
            <span
              className={cn(
                'tnum text-lg font-medium leading-none sm:text-xl',
                isSelected ? 'text-primary' : 'text-foreground',
              )}
            >
              {formatCount(current[key])}
            </span>
            <AnalyticsDelta delta={deltas[key]} />
          </button>
        );
      })}
    </div>
  );
};

export default AnalyticsMetricSelector;
