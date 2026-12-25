import React, { useEffect, useMemo, useState } from 'react';
import ReactECharts from 'echarts-for-react';
import * as echarts from 'echarts';
import type { EChartsOption } from 'echarts';
import { cn } from '@/lib/utils';
import AnalyticsCard from './AnalyticsCard';
import { formatCount } from './analytics-format';
import {
  getTrafficGeoRows,
  getTrafficMetricLabel,
  getTrafficMetricShort,
  type TrafficGeoScope,
  type TrafficMetricKey,
  type TrafficPeriodKey,
} from '@/lib/traffic-stats-demo';

const BASE_URL: string = import.meta.env.BASE_URL.endsWith('/')
  ? import.meta.env.BASE_URL
  : `${import.meta.env.BASE_URL}/`;

const MAP_CONFIG: Record<TrafficGeoScope, { mapName: string; url: string }> = {
  country: { mapName: 'tongji-world', url: `${BASE_URL}maps/world.json` },
  province: { mapName: 'tongji-china', url: `${BASE_URL}maps/china.json` },
};

const SCOPES: Array<{ key: TrafficGeoScope; label: string }> = [
  { key: 'country', label: '按国家' },
  { key: 'province', label: '按省份' },
];

interface TrafficGeoCardProps {
  period: TrafficPeriodKey;
  metric: TrafficMetricKey;
}

const TrafficGeoCard: React.FC<TrafficGeoCardProps> = ({ period, metric }) => {
  const [scope, setScope] = useState<TrafficGeoScope>('country');
  const [mapVersion, setMapVersion] = useState(0);
  const config = MAP_CONFIG[scope];

  useEffect(() => {
    if (echarts.getMap(config.mapName)) return;
    let cancelled = false;
    fetch(config.url)
      .then((response) => response.json())
      .then((json) => {
        if (cancelled) return;
        let geoJson = json;
        if (scope === 'country' && Array.isArray(json?.features)) {
          geoJson = {
            ...json,
            features: json.features.filter(
              (feature: { properties?: { name?: string } }) =>
                feature?.properties?.name !== 'Antarctica',
            ),
          };
        }
        echarts.registerMap(config.mapName, geoJson);
        setMapVersion((version) => version + 1);
      })
      .catch(() => {
        if (!cancelled) setMapVersion((version) => version + 1);
      });
    return () => {
      cancelled = true;
    };
  }, [config.mapName, config.url, scope]);

  const rows = useMemo(
    () => getTrafficGeoRows(scope, period, metric),
    [scope, period, metric],
  );

  const mapReady = Boolean(echarts.getMap(config.mapName));

  const option = useMemo<EChartsOption>(() => {
    const maxValue = Math.max(1, ...rows.map((row) => row.value));
    const metricShort = getTrafficMetricShort(metric);
    return {
      tooltip: {
        trigger: 'item',
        formatter: (params: unknown) => {
          const name = (params as { name?: string }).name ?? '';
          const row = rows.find((item) => item.geoName === name);
          if (!row) return name;
          return `${row.name}<br/>${metricShort}：${formatCount(row.value)}（${row.percentage.toFixed(1)}%）`;
        },
      },
      visualMap: {
        min: 0,
        max: maxValue,
        left: 4,
        bottom: 4,
        itemWidth: 10,
        itemHeight: 80,
        text: ['高', '低'],
        textStyle: { fontSize: 10, color: '#8a7f70' },
        inRange: { color: ['#f4ecdc', '#d9b26a', '#8c422c'] },
        calculable: false,
      },
      series: [
        {
          type: 'map',
          map: config.mapName,
          roam: false,
          zoom: scope === 'country' ? 1.05 : 1.12,
          top: 8,
          bottom: 8,
          left: 'center',
          selectedMode: false,
          label: { show: false },
          itemStyle: {
            areaColor: '#f6f1e6',
            borderColor: '#ddd2bd',
            borderWidth: 0.5,
          },
          emphasis: {
            label: { show: false },
            itemStyle: { areaColor: '#c79a4a' },
          },
          data: rows.map((row) => ({ name: row.geoName, value: row.value })),
        },
      ],
    };
  }, [rows, config.mapName, scope, metric, mapVersion]);

  const tabs = (
    <div className="flex items-center gap-1.5" role="tablist" aria-label="地域维度">
      {SCOPES.map((item) => (
        <button
          key={item.key}
          type="button"
          role="tab"
          aria-selected={scope === item.key}
          onClick={() => setScope(item.key)}
          className={cn(
            'rounded-md border px-3 py-1.5 text-[12px] transition-colors',
            scope === item.key
              ? 'border-wheat-deep bg-wheat/20 font-medium text-wheat-deep'
              : 'border-card-border bg-card text-muted-foreground hover:bg-muted/50',
          )}
        >
          {item.label}
        </button>
      ))}
    </div>
  );

  return (
    <AnalyticsCard
      title="地域分布"
      hint={`按${scope === 'country' ? '国家 / 地区' : '省份'}统计 · ${getTrafficMetricLabel(metric)} 来源`}
      action={tabs}
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <div className="h-[300px] w-full overflow-hidden">
          {mapReady && rows.length > 0 ? (
            <ReactECharts
              option={option}
              theme="ud"
              className="h-[300px] w-full"
              notMerge
            />
          ) : null}
        </div>

        <div className="min-w-0">
          <div className="flex items-center gap-2 border-b border-border pb-2 text-[11px] text-muted-foreground">
            <span className="min-w-0 flex-1">{scope === 'country' ? '国家 / 地区' : '省份'}</span>
            <span className="w-16 text-right">{getTrafficMetricShort(metric)}</span>
            <span className="w-12 text-right">占比</span>
          </div>
          <ol className="mt-2 max-h-[276px] space-y-1.5 overflow-y-auto pr-1">
            {rows.map((row, index) => (
              <li key={row.id} className="flex items-center gap-2 text-[12px] leading-5">
                <span className="tnum w-4 shrink-0 text-right text-muted-foreground">
                  {index + 1}
                </span>
                <span className="min-w-0 flex-1 truncate text-foreground">{row.name}</span>
                <span className="tnum w-16 shrink-0 text-right text-foreground">
                  {formatCount(row.value)}
                </span>
                <span className="tnum w-12 shrink-0 text-right text-muted-foreground">
                  {row.percentage.toFixed(1)}%
                </span>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </AnalyticsCard>
  );
};

export default TrafficGeoCard;
