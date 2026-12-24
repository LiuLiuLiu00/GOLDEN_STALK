import React, { useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import type {
  AdminAnalyticsResponse,
  AnalyticsCountryRow,
  AnalyticsRealtimeMinute,
} from '@shared/api.interface';
import AnalyticsCard from './AnalyticsCard';
import AnalyticsRealtimeDialog from './AnalyticsRealtimeDialog';
import { formatCount, formatShare, sharePercent } from './analytics-format';
import { tr } from '@/lib/admin-i18n';

interface AnalyticsRealtimeCardProps {
  realtime: AdminAnalyticsResponse['realtime'];
  countries: AnalyticsCountryRow[];
}

const AnalyticsRealtimeCard: React.FC<AnalyticsRealtimeCardProps> = ({
  realtime,
  countries,
}) => {
  const [dialogOpen, setDialogOpen] = useState<boolean>(false);

  const topCountries = useMemo(
    () =>
      [...countries]
        .sort((a: AnalyticsCountryRow, b: AnalyticsCountryRow) => b.visitors - a.visitors)
        .slice(0, 5),
    [countries],
  );

  const points: AnalyticsRealtimeMinute[] = realtime.perMinute;
  const maxUsers: number = points.reduce(
    (max: number, point: AnalyticsRealtimeMinute) => Math.max(max, point.users),
    0,
  );
  const earliestLabel: string = points.length > 0 ? points[0].label : '—';
  const latestLabel: string = points.length > 0 ? points[points.length - 1].label : '—';

  return (
    <AnalyticsCard
      title={tr("过去 30 分钟的活跃访客数")}
      action={
        <span className="inline-flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
          {tr('实时')}
        </span>
      }
    >
      <div className="flex items-end gap-2">
        <p className="tnum text-3xl font-medium leading-none text-foreground">
          {formatCount(realtime.activeUsers30m)}
        </p>
        <span className="pb-0.5 text-[12px] text-muted-foreground">{tr('位访客')}</span>
      </div>

      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-[12px] text-muted-foreground">{tr('每分钟活跃用户数')}</h3>
          <span className="text-[11px] text-muted-foreground">{tr('最近 30 分钟')}</span>
        </div>
        {points.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted-foreground">{tr('暂无分钟活跃数据')}</p>
        ) : (
          <>
            <div
              className="mt-2 flex h-16 items-end gap-[2px]"
              role="group"
              aria-label={tr("每分钟活跃用户数柱状图")}
            >
              {points.map((point: AnalyticsRealtimeMinute, index: number) => {
                const heightPct: number =
                  maxUsers > 0 ? Math.max((point.users / maxUsers) * 100, 4) : 4;
                const isLast: boolean = index === points.length - 1;
                return (
                  <div
                    key={point.minute}
                    role="img"
                    aria-label={`${point.label}${tr('，')}${point.users} ${tr('位活跃访客')}`}
                    className={cn(
                      'min-w-0 flex-1 rounded-sm',
                      point.users === 0 ? 'bg-muted' : isLast ? 'bg-primary' : 'bg-wheat',
                    )}
                    style={{ height: `${heightPct}%` }}
                  />
                );
              })}
            </div>
            <div className="mt-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
              <span className="tnum">{earliestLabel}</span>
              <span className="tnum">{latestLabel}</span>
            </div>
          </>
        )}
      </div>

      <div className="mt-4 border-t border-border pt-4">
        <h3 className="text-[12px] text-muted-foreground">{tr('国家 / 地区')}</h3>
        {topCountries.length === 0 ? (
          <p className="mt-2 text-[12px] text-muted-foreground">{tr('暂无国家/地区数据')}</p>
        ) : (
          <ul className="mt-2 space-y-2.5">
            {topCountries.map((row: AnalyticsCountryRow, index: number) => (
              <li key={`${row.country}-${index}`} className="space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-[12px] text-foreground">
                    {row.country || tr('未知地区')}
                  </span>
                  <span className="tnum shrink-0 text-[12px] text-foreground">
                    {formatCount(row.visitors)}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-wheat-deep"
                      style={{ width: `${sharePercent(row.share)}%` }}
                    />
                  </div>
                  <span className="tnum w-11 shrink-0 text-right text-[11px] text-muted-foreground">
                    {formatShare(row.share)}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-4 w-full"
        onClick={() => setDialogOpen(true)}
      >
        {tr('查看实时报告')}
        <ArrowRight className="size-3.5" />
      </Button>

      <AnalyticsRealtimeDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        activeUsers30m={realtime.activeUsers30m}
        perMinute={realtime.perMinute}
        recentEvents={realtime.recentEvents}
      />
    </AnalyticsCard>
  );
};

export default AnalyticsRealtimeCard;
