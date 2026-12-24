import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type {
  AnalyticsRecentEvent,
  AnalyticsRealtimeMinute,
} from '@shared/api.interface';
import AnalyticsEmptyState from './AnalyticsEmptyState';
import { deviceTypeLabel, formatClock, formatCount } from './analytics-format';
import { tr } from '@/lib/admin-i18n';

const MINUTE_COLOR = '#8c422c';

interface AnalyticsRealtimeDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  activeUsers30m: number;
  perMinute: AnalyticsRealtimeMinute[];
  recentEvents: AnalyticsRecentEvent[];
}

const AnalyticsRealtimeDialog: React.FC<AnalyticsRealtimeDialogProps> = ({
  open,
  onOpenChange,
  activeUsers30m,
  perMinute,
  recentEvents,
}) => {
  const { option, hasData } = useMemo(() => {
    const labels: string[] = perMinute.map((item: AnalyticsRealtimeMinute) => item.label);
    const users: number[] = perMinute.map((item: AnalyticsRealtimeMinute) => item.users);
    const hasAnyValue: boolean = users.some((value: number) => value > 0);
    const chartOption: EChartsOption = {
      color: [MINUTE_COLOR],
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, type: 'scroll', data: [tr('活跃访客')] },
      grid: { left: '3%', right: '4%', top: 20, bottom: '20%', containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLabel: { hideOverlap: true },
      },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: tr('活跃访客'),
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.5, color: MINUTE_COLOR },
          itemStyle: { color: MINUTE_COLOR },
          areaStyle: { color: MINUTE_COLOR, opacity: 0.08 },
          data: users,
        },
      ],
    };
    return { option: chartOption, hasData: hasAnyValue };
  }, [perMinute]);

  const rangeLabel: string =
    perMinute.length > 0
      ? `${perMinute[0].label} – ${perMinute[perMinute.length - 1].label}`
      : '—';
  const events: AnalyticsRecentEvent[] = recentEvents.slice(0, 20);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{tr('实时报告')}</DialogTitle>
          <DialogDescription>{tr('最近 30 分钟的活跃访客与最新事件')}</DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="rounded-lg border border-card-border bg-card p-4">
            <p className="text-[12px] text-muted-foreground">{tr('过去 30 分钟活跃访客')}</p>
            <p className="tnum mt-1.5 text-3xl font-medium leading-none text-primary">
              {formatCount(activeUsers30m)}
            </p>
          </div>

          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-foreground">{tr('每分钟活跃用户数')}</h3>
              <span className="tnum text-[11px] text-muted-foreground">{rangeLabel}</span>
            </div>
            {hasData ? (
              <ReactECharts option={option} theme="ud" className="h-[300px] w-full" notMerge />
            ) : (
              <div className="flex h-[300px] items-center justify-center rounded-lg border border-dashed border-border">
                <AnalyticsEmptyState
                  title={tr("暂无分钟活跃数据")}
                  description={tr("最近 30 分钟还没有访客活动。")}
                  className="p-0"
                />
              </div>
            )}
          </div>

          <div>
            <h3 className="mb-2 text-[13px] font-medium text-foreground">{tr('最近事件')}</h3>
            {events.length === 0 ? (
              <AnalyticsEmptyState
                title={tr("暂无最近事件")}
                description={tr("有访客行为后会出现在这里。")}
                className="rounded-lg border border-dashed border-border p-4"
              />
            ) : (
              <ul className="max-h-64 divide-y divide-border overflow-y-auto rounded-lg border border-card-border bg-card">
                {events.map((event: AnalyticsRecentEvent) => (
                  <li key={event.id} className="flex items-start gap-3 px-3 py-2.5">
                    <span className="tnum mt-0.5 shrink-0 text-[11px] text-muted-foreground">
                      {formatClock(event.occurredAt)}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[13px] text-foreground">
                        {event.label || event.eventType}
                        {event.productName ? (
                          <span className="text-muted-foreground"> · {event.productName}</span>
                        ) : null}
                      </p>
                      <p className="font-mono break-all text-[11px] text-muted-foreground">
                        {event.pagePath}
                      </p>
                      <p className="mt-0.5 text-[11px] text-muted-foreground">
                        {event.country || tr('未知地区')} · {deviceTypeLabel(event.deviceType)} ·{' '}
                        {event.sourceLabel || event.sourceChannel || tr('直接访问')}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AnalyticsRealtimeDialog;
