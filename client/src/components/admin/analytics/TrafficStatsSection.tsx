import React, { useMemo, useState } from 'react';
import { cn } from '@/lib/utils';
import AnalyticsCard from './AnalyticsCard';
import TrafficGeoCard from './TrafficGeoCard';
import TrafficTrendChart from './TrafficTrendChart';
import { formatCount } from './analytics-format';
import DemoTag from '@/pages/admin/components/DemoTag';
import {
  getTrafficMetricLabel,
  getTrafficPeriodLabel,
  getTrafficTrend,
  TRAFFIC_COMPARES,
  TRAFFIC_METRICS,
  TRAFFIC_PERIODS,
  TRAFFIC_TODAY_ROWS,
  type TrafficCompareKey,
  type TrafficMetricKey,
  type TrafficPeriodKey,
} from '@/lib/traffic-stats-demo';

const pillClass = (active: boolean, extra?: string): string =>
  cn(
    'rounded-md border px-2.5 py-1.5 text-[12px] leading-4 transition-colors',
    active
      ? 'border-wheat-deep bg-wheat/20 font-medium text-wheat-deep'
      : 'border-card-border bg-card text-muted-foreground hover:bg-muted/50',
    extra,
  );

const TrafficStatsSection: React.FC = () => {
  const [period, setPeriod] = useState<TrafficPeriodKey>('today');
  const [metric, setMetric] = useState<TrafficMetricKey>('pv');
  const [compare, setCompare] = useState<TrafficCompareKey | null>('prevDay');

  const trend = useMemo(
    () => getTrafficTrend(period, metric, compare),
    [period, metric, compare],
  );

  const upMark = (show?: boolean): React.ReactNode =>
    show ? (
      <span className="ml-1 align-middle text-[11px] font-medium text-success" aria-label="上升">
        ↑
      </span>
    ) : null;

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-5">
        <div>
          <h2 className="font-display text-lg font-medium text-foreground">站点访问统计</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">
            按时间范围、指标与地域查看站点整体流量
          </p>
        </div>
        <DemoTag />
      </div>

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3 rounded-xl border border-card-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="时间范围">
          {TRAFFIC_PERIODS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={period === item.key}
              onClick={() => setPeriod(item.key)}
              className={pillClass(period === item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="统计指标">
          {TRAFFIC_METRICS.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={metric === item.key}
              onClick={() => setMetric(item.key)}
              className={pillClass(metric === item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="对比维度">
          <span className="text-[11px] text-muted-foreground">对比</span>
          {TRAFFIC_COMPARES.map((item) => (
            <button
              key={item.key}
              type="button"
              aria-pressed={compare === item.key}
              onClick={() => setCompare(compare === item.key ? null : item.key)}
              className={pillClass(compare === item.key)}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <AnalyticsCard title="今日流量" hint="实时累加，含今日预估" contentClassName="p-0">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-border text-[11px] text-muted-foreground">
                <th className="px-5 py-2.5 text-left font-medium">时间</th>
                <th className="px-3 py-2.5 text-right font-medium">浏览量 PV</th>
                <th className="px-3 py-2.5 text-right font-medium">独立访客 UV</th>
                <th className="px-3 py-2.5 text-right font-medium">IP 数</th>
                <th className="px-3 py-2.5 text-right font-medium">跳出率</th>
                <th className="px-3 py-2.5 text-right font-medium">平均访问时长</th>
                <th className="px-5 py-2.5 text-right font-medium">转化数</th>
              </tr>
            </thead>
            <tbody>
              {TRAFFIC_TODAY_ROWS.map((row) => (
                <tr key={row.key} className="border-b border-border/70 last:border-0">
                  <td className="px-5 py-3 text-foreground">{row.label}</td>
                  <td className="tnum px-3 py-3 text-right text-foreground">
                    {formatCount(row.pv)}
                  </td>
                  <td className="tnum px-3 py-3 text-right text-foreground">
                    {formatCount(row.uv)}
                    {upMark(row.estimate)}
                  </td>
                  <td className="tnum px-3 py-3 text-right text-foreground">
                    {formatCount(row.ip)}
                    {upMark(row.estimate)}
                  </td>
                  <td className="tnum px-3 py-3 text-right text-muted-foreground">
                    {row.bounceRate}
                  </td>
                  <td className="tnum px-3 py-3 text-right text-muted-foreground">
                    {row.avgDuration}
                  </td>
                  <td className="tnum px-5 py-3 text-right text-foreground">
                    {formatCount(row.conversions)}
                    {upMark(row.estimate)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </AnalyticsCard>

      <AnalyticsCard
        title="趋势图"
        hint={`${getTrafficPeriodLabel(period)} · ${getTrafficMetricLabel(metric)}`}
      >
        <TrafficTrendChart data={trend} />
      </AnalyticsCard>

      <TrafficGeoCard period={period} metric={metric} />
    </section>
  );
};

export default TrafficStatsSection;
