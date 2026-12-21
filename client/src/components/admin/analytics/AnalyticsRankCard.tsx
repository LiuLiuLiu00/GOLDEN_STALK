import React from 'react';
import type { LucideIcon } from 'lucide-react';
import AnalyticsCard from './AnalyticsCard';
import AnalyticsEmptyState from './AnalyticsEmptyState';
import { formatShare, sharePercent } from './analytics-format';

export interface AnalyticsRankRow {
  key: string;
  label: string;
  value: string;
  detail?: string;
  share: number;
}

interface AnalyticsRankCardProps {
  title: string;
  hint?: string;
  rows: AnalyticsRankRow[];
  emptyTitle: string;
  emptyDescription: string;
  emptyIcon?: LucideIcon;
  listClassName?: string;
}

const AnalyticsRankCard: React.FC<AnalyticsRankCardProps> = ({
  title,
  hint,
  rows,
  emptyTitle,
  emptyDescription,
  emptyIcon,
  listClassName = 'space-y-3',
}) => {
  return (
    <AnalyticsCard title={title} hint={hint}>
      {rows.length === 0 ? (
        <AnalyticsEmptyState
          icon={emptyIcon}
          title={emptyTitle}
          description={emptyDescription}
          className="p-4 md:p-6"
        />
      ) : (
        <ul className={listClassName}>
          {rows.map((row: AnalyticsRankRow) => (
            <li key={row.key} className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-[13px] text-foreground">{row.label}</span>
                <span className="tnum shrink-0 text-[13px] font-medium text-foreground">
                  {row.value}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-wheat-deep"
                    style={{ width: `${sharePercent(row.share)}%` }}
                  />
                </div>
                <span className="tnum w-12 shrink-0 text-right text-[11px] text-muted-foreground">
                  {formatShare(row.share)}
                </span>
              </div>
              {row.detail ? (
                <p className="tnum text-[11px] text-muted-foreground">{row.detail}</p>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </AnalyticsCard>
  );
};

export default AnalyticsRankCard;
