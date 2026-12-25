import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAdminAnalytics } from '@/hooks/use-admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import {
  ANALYTICS_RANGES,
  type AdminAnalyticsResponse,
  type AnalyticsMetricKey,
  type AnalyticsRangeDays,
} from '@shared/api.interface';
import AnalyticsCard from '@/components/admin/analytics/AnalyticsCard';
import AnalyticsFunnelCard from '@/components/admin/analytics/AnalyticsFunnelCard';
import AnalyticsLoadingSkeleton from '@/components/admin/analytics/AnalyticsLoadingSkeleton';
import AnalyticsMetricSelector from '@/components/admin/analytics/AnalyticsMetricSelector';
import AnalyticsProductsTable from '@/components/admin/analytics/AnalyticsProductsTable';
import {
  AnalyticsChannelsCard,
  AnalyticsCountriesCard,
  AnalyticsDevicesCard,
  AnalyticsSurveyCard,
} from '@/components/admin/analytics/AnalyticsRankCards';
import AnalyticsRealtimeCard from '@/components/admin/analytics/AnalyticsRealtimeCard';
import AnalyticsTopPagesTable from '@/components/admin/analytics/AnalyticsTopPagesTable';
import AnalyticsTrendChart from '@/components/admin/analytics/AnalyticsTrendChart';
import {
  formatRangeLabel,
  formatRefreshTime,
} from '@/components/admin/analytics/analytics-format';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';

const AdminAnalyticsPage: React.FC = () => {
  const token: string = getAdminToken() ?? '';
  const [days, setDays] = useState<AnalyticsRangeDays>(28);
  const [metric, setMetric] = useState<AnalyticsMetricKey>('newVisitors');
  const query = useAdminAnalytics(token, days);

  const data: AdminAnalyticsResponse | undefined = query.data;
  const generatedAt: string | null = data ? data.generatedAt : null;

  const handleViewDetail = () => {
    const target = document.getElementById('analytics-detail');
    if (!target) return;
    const reduceMotion: boolean = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  const headerActions = (
    <>
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="时间范围">
        {ANALYTICS_RANGES.map((range: AnalyticsRangeDays) => (
          <Button
            key={range}
            type="button"
            size="sm"
            variant={days === range ? 'default' : 'outline'}
            aria-pressed={days === range}
            onClick={() => setDays(range)}
          >
            {formatRangeLabel(range)}
          </Button>
        ))}
      </div>
      <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-2.5 py-1 text-[11px] leading-none text-muted-foreground">
        <span className="size-1.5 rounded-full bg-success" aria-hidden="true" />
        每 30 秒自动刷新
        {generatedAt ? (
          <span className="tnum text-foreground/70">· {formatRefreshTime(generatedAt)}</span>
        ) : null}
      </span>
      {data?.hasDemoData ? (
        <span className="inline-flex shrink-0 items-center rounded-sm border border-wheat-deep/35 bg-wheat/20 px-1.5 py-0.5 text-[10px] font-medium leading-none text-wheat-deep">
          含示例历史流量
        </span>
      ) : null}
    </>
  );

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="流量看板"
        description="访问趋势、来源渠道与商品转化概览"
        actions={headerActions}
      />

      {query.isPending ? (
        <AnalyticsLoadingSkeleton />
      ) : query.isError || !data ? (
        <AdminErrorState
          message={getApiErrorMessage(query.error, '加载流量数据失败')}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : (
        <>
          <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
            <AnalyticsCard title="访问趋势" hint="当前周期与上一周期对比">
              <AnalyticsMetricSelector
                current={data.summary.current}
                deltas={data.summary.deltas}
                selected={metric}
                onSelect={setMetric}
              />
              <div className="mt-4">
                <AnalyticsTrendChart trend={data.trend} metric={metric} />
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <span className="tnum text-[11px] text-muted-foreground">
                  {formatRangeLabel(days)} · 与上一周期对比
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={handleViewDetail}>
                  查看报告概况
                  <ArrowRight className="size-3.5" />
                </Button>
              </div>
            </AnalyticsCard>

            <AnalyticsRealtimeCard realtime={data.realtime} countries={data.countries} />
          </div>

          <AnalyticsFunnelCard funnel={data.funnel} />

          <div id="analytics-detail" className="scroll-mt-20 space-y-5 lg:scroll-mt-6">
            <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-4">
              <AnalyticsChannelsCard channels={data.channels} />
              <AnalyticsCountriesCard countries={data.countries} />
              <AnalyticsDevicesCard devices={data.devices} />
              <AnalyticsSurveyCard survey={data.survey} surveyTotal={data.surveyTotal} />
            </div>
            <div className="space-y-5">
              <AnalyticsCard
                title="Top pages"
                hint="浏览量最高的页面"
                contentClassName="p-2 sm:p-3"
              >
                <AnalyticsTopPagesTable rows={data.topPages} />
              </AnalyticsCard>
              <AnalyticsCard
                title="商品表现"
                hint="浏览、加购与成交转化"
                contentClassName="p-2 sm:p-3"
              >
                <AnalyticsProductsTable rows={data.products} />
              </AnalyticsCard>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
