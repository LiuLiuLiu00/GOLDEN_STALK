import React, { useMemo } from 'react';
import ReactECharts from 'echarts-for-react';
import type { EChartsOption } from 'echarts';
import type { TrafficTrendData } from '@/lib/traffic-stats-demo';

const CURRENT_COLOR = '#8c422c';
const PREVIOUS_COLOR = '#d2a756';

interface TrafficTrendChartProps {
  data: TrafficTrendData;
}

const TrafficTrendChart: React.FC<TrafficTrendChartProps> = ({ data }) => {
  const option = useMemo<EChartsOption>(() => {
    const series: NonNullable<EChartsOption['series']> = [
      {
        name: data.currentName,
        type: 'line',
        smooth: true,
        showSymbol: false,
        lineStyle: { width: 2.5, color: CURRENT_COLOR },
        itemStyle: { color: CURRENT_COLOR },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0,
            y: 0,
            x2: 0,
            y2: 1,
            colorStops: [
              { offset: 0, color: 'rgba(140, 66, 44, 0.18)' },
              { offset: 1, color: 'rgba(140, 66, 44, 0.01)' },
            ],
          },
        },
        data: data.current,
      },
    ];
    if (data.compare) {
      series.push({
        name: data.compareName,
        type: 'line',
        smooth: true,
        showSymbol: false,
        lineStyle: { width: 1.5, type: 'dashed', color: PREVIOUS_COLOR },
        itemStyle: { color: PREVIOUS_COLOR },
        data: data.compare,
      });
    }

    return {
      color: [CURRENT_COLOR, PREVIOUS_COLOR],
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, type: 'scroll' },
      grid: { left: '3%', right: '4%', top: 20, bottom: '18%', containLabel: true },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: data.labels,
        axisLabel: { hideOverlap: true },
      },
      yAxis: { type: 'value', minInterval: 1 },
      series,
    };
  }, [data]);

  return <ReactECharts option={option} theme="ud" className="h-[300px] w-full" notMerge />;
};

export default TrafficTrendChart;
