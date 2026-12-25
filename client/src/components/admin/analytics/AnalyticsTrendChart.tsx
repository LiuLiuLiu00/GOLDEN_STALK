import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import { Activity } from 'lucide-react';
import {
  ANALYTICS_METRIC_LABELS,
  type AnalyticsMetricKey,
  type AnalyticsTrendPoint,
} from '@shared/api.interface';
import AnalyticsEmptyState from './AnalyticsEmptyState';
import { tr } from '@/lib/admin-i18n';

const CURRENT_COLOR = '#8c422c';
const PREVIOUS_COLOR = '#d2a756';

interface AnalyticsTrendChartProps {
  trend: AnalyticsTrendPoint[];
  metric: AnalyticsMetricKey;
}

const AnalyticsTrendChart: React.FC<AnalyticsTrendChartProps> = ({ trend, metric }) => {
  const { option, hasData } = useMemo(() => {
    const labels: string[] = trend.map((point: AnalyticsTrendPoint) => point.label);
    const currentData: number[] = trend.map(
      (point: AnalyticsTrendPoint) => point.current[metric],
    );
    const previousData: number[] = trend.map(
      (point: AnalyticsTrendPoint) => point.previous[metric],
    );
    const hasAnyValue: boolean =
      currentData.some((value: number) => value > 0) ||
      previousData.some((value: number) => value > 0);
    const chartOption: EChartsOption = {
      color: [CURRENT_COLOR, PREVIOUS_COLOR],
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, type: 'scroll', data: [tr('当前周期'), tr('上一周期')] },
      grid: { left: '3%', right: '4%', top: 24, bottom: '20%', containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: labels,
        axisLabel: { hideOverlap: true },
      },
      yAxis: { type: 'value', minInterval: 1 },
      series: [
        {
          name: tr('当前周期'),
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 2.5, color: CURRENT_COLOR },
          itemStyle: { color: CURRENT_COLOR },
          data: currentData,
        },
        {
          name: tr('上一周期'),
          type: 'line',
          smooth: true,
          showSymbol: false,
          lineStyle: { width: 1.5, type: 'dashed', color: PREVIOUS_COLOR },
          itemStyle: { color: PREVIOUS_COLOR },
          data: previousData,
        },
      ],
    };
    return { option: chartOption, hasData: hasAnyValue };
  }, [trend, metric]);

  if (trend.length === 0 || !hasData) {
    return (
      <div className="flex h-[340px] items-center justify-center">
        <AnalyticsEmptyState
          icon={Activity}
          title={`${tr('暂无')}${ANALYTICS_METRIC_LABELS[metric].toLowerCase()}${tr('数据')}`}
          description={tr("所选时间范围内还没有对应的访问记录。")}
        />
      </div>
    );
  }

  return <ReactECharts option={option} theme="ud" className="h-[340px] w-full" notMerge />;
};

export default AnalyticsTrendChart;
