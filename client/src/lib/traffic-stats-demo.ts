export type TrafficPeriodKey = 'today' | 'yesterday' | 'last7' | 'last30' | 'last60' | 'last90';
export type TrafficMetricKey = 'pv' | 'uv' | 'ip';
export type TrafficCompareKey = 'prevDay' | 'prevWeek';
export type TrafficGeoScope = 'country' | 'province';

export const TRAFFIC_PERIODS: Array<{ key: TrafficPeriodKey; label: string }> = [
  { key: 'today', label: '今日' },
  { key: 'yesterday', label: '昨日' },
  { key: 'last7', label: '近 7 天' },
  { key: 'last30', label: '近 30 天' },
  { key: 'last60', label: '近 60 天' },
  { key: 'last90', label: '近 90 天' },
];

export const TRAFFIC_METRICS: Array<{ key: TrafficMetricKey; label: string; short: string }> = [
  { key: 'pv', label: '浏览量 PV', short: 'PV' },
  { key: 'uv', label: '独立访客 UV', short: 'UV' },
  { key: 'ip', label: 'IP 数', short: 'IP' },
];

export const TRAFFIC_COMPARES: Array<{ key: TrafficCompareKey; label: string }> = [
  { key: 'prevDay', label: '较前一日' },
  { key: 'prevWeek', label: '较上周同期' },
];

export const getTrafficPeriodLabel = (key: TrafficPeriodKey): string =>
  TRAFFIC_PERIODS.find((item) => item.key === key)?.label ?? key;

export const getTrafficMetricLabel = (key: TrafficMetricKey): string =>
  TRAFFIC_METRICS.find((item) => item.key === key)?.label ?? key;

export const getTrafficMetricShort = (key: TrafficMetricKey): string =>
  TRAFFIC_METRICS.find((item) => item.key === key)?.short ?? key;

export interface TrafficTodayRow {
  key: 'today' | 'yesterday' | 'estimate';
  label: string;
  pv: number;
  uv: number;
  ip: number;
  bounceRate: string;
  avgDuration: string;
  conversions: number;
  estimate?: boolean;
}

export const TRAFFIC_TODAY_ROWS: TrafficTodayRow[] = [
  {
    key: 'today',
    label: '今日',
    pv: 11664,
    uv: 4259,
    ip: 4113,
    bounceRate: '81.27%',
    avgDuration: '00:02:15',
    conversions: 95,
  },
  {
    key: 'yesterday',
    label: '昨日',
    pv: 19050,
    uv: 4124,
    ip: 4036,
    bounceRate: '80.78%',
    avgDuration: '00:02:41',
    conversions: 115,
  },
  {
    key: 'estimate',
    label: '今日预估',
    pv: 18662,
    uv: 6826,
    ip: 6718,
    bounceRate: '—',
    avgDuration: '—',
    conversions: 185,
    estimate: true,
  },
];

export interface TrafficTrendData {
  labels: string[];
  current: number[];
  compare: number[] | null;
  currentName: string;
  compareName: string;
}

interface TrafficGeoBaseRow {
  id: string;
  name: string;
  geoName: string;
  base: number;
  share: number;
}

const COUNTRY_ROWS: TrafficGeoBaseRow[] = [
  { id: 'us', name: '美国', geoName: 'United States', base: 9105, share: 7.1 },
  { id: 'gb', name: '英国', geoName: 'United Kingdom', base: 8812, share: 6.9 },
  { id: 'au', name: '澳大利亚', geoName: 'Australia', base: 8432, share: 6.6 },
  { id: 'jp', name: '日本', geoName: 'Japan', base: 7917, share: 6.2 },
  { id: 'cn', name: '中国', geoName: 'China', base: 7623, share: 6.0 },
  { id: 'kr', name: '韩国', geoName: 'Korea', base: 7312, share: 5.7 },
  { id: 'ca', name: '加拿大', geoName: 'Canada', base: 7132, share: 5.6 },
  { id: 'de', name: '德国', geoName: 'Germany', base: 6582, share: 5.1 },
  { id: 'fr', name: '法国', geoName: 'France', base: 6223, share: 4.9 },
  { id: 'in', name: '印度', geoName: 'India', base: 5856, share: 4.6 },
  { id: 'it', name: '意大利', geoName: 'Italy', base: 5598, share: 4.4 },
  { id: 'es', name: '西班牙', geoName: 'Spain', base: 5221, share: 4.1 },
  { id: 'nl', name: '荷兰', geoName: 'Netherlands', base: 4880, share: 3.8 },
];

const PROVINCE_ROWS: TrafficGeoBaseRow[] = [
  { id: 'bj', name: '北京', geoName: '北京', base: 188800, share: 12.0 },
  { id: 'sh', name: '上海', geoName: '上海', base: 168800, share: 10.7 },
  { id: 'gd', name: '广东', geoName: '广东', base: 148800, share: 9.4 },
  { id: 'zj', name: '浙江', geoName: '浙江', base: 138800, share: 8.8 },
  { id: 'js', name: '江苏', geoName: '江苏', base: 128800, share: 8.2 },
  { id: 'sd', name: '山东', geoName: '山东', base: 118800, share: 7.5 },
  { id: 'sc', name: '四川', geoName: '四川', base: 108800, share: 6.9 },
  { id: 'ha', name: '河南', geoName: '河南', base: 98800, share: 6.3 },
  { id: 'hb', name: '湖北', geoName: '湖北', base: 88800, share: 5.6 },
  { id: 'hn', name: '湖南', geoName: '湖南', base: 78800, share: 5.0 },
  { id: 'fj', name: '福建', geoName: '福建', base: 68800, share: 4.4 },
  { id: 'ah', name: '安徽', geoName: '安徽', base: 58800, share: 3.7 },
  { id: 'he', name: '河北', geoName: '河北', base: 48800, share: 3.1 },
  { id: 'sn', name: '陕西', geoName: '陕西', base: 38800, share: 2.5 },
  { id: 'ln', name: '辽宁', geoName: '辽宁', base: 28800, share: 1.8 },
  { id: 'cq', name: '重庆', geoName: '重庆', base: 18800, share: 1.2 },
  { id: 'jx', name: '江西', geoName: '江西', base: 15800, share: 1.0 },
  { id: 'hl', name: '黑龙江', geoName: '黑龙江', base: 12800, share: 0.8 },
  { id: 'jl', name: '吉林', geoName: '吉林', base: 10800, share: 0.7 },
  { id: 'sx', name: '山西', geoName: '山西', base: 8800, share: 0.6 },
];

export interface TrafficGeoRow {
  id: string;
  name: string;
  geoName: string;
  value: number;
  percentage: number;
}

const PERIOD_FACTORS: Record<TrafficPeriodKey, number> = {
  today: 1,
  yesterday: 1.63,
  last7: 7.4,
  last30: 30.8,
  last60: 62,
  last90: 93,
};

const METRIC_FACTORS: Record<TrafficMetricKey, number> = {
  pv: 1,
  uv: 0.365,
  ip: 0.3526,
};

export const getTrafficGeoRows = (
  scope: TrafficGeoScope,
  period: TrafficPeriodKey,
  metric: TrafficMetricKey,
): TrafficGeoRow[] => {
  const source = scope === 'country' ? COUNTRY_ROWS : PROVINCE_ROWS;
  const factor = PERIOD_FACTORS[period] * METRIC_FACTORS[metric];
  return source
    .map((row) => ({
      id: row.id,
      name: row.name,
      geoName: row.geoName,
      value: Math.max(1, Math.round(row.base * factor)),
      percentage: row.share,
    }))
    .sort((a, b) => b.value - a.value);
};

const TODAY_HOURLY_PV: number[] = [
  1180, 880, 700, 300, 270, 340, 430, 580, 700, 680, 690, 720,
  760, 860, 920, 905, 390, 120, 60, 40, 25, 18, 12, 10,
];

const PREV_HOURLY_PV: number[] = [
  1150, 1020, 700, 420, 330, 320, 420, 560, 660, 680, 700, 760,
  800, 860, 930, 960, 620, 420, 350, 560, 880, 1020, 1070, 1170,
];

const HOUR_LABELS: string[] = Array.from({ length: 24 }, (_, hour) => String(hour));

const buildDateLabels = (days: number, offsetDays: number): string[] => {
  const base = new Date();
  base.setHours(0, 0, 0, 0);
  base.setDate(base.getDate() - offsetDays);
  const labels: string[] = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const date = new Date(base.getTime());
    date.setDate(base.getDate() - i);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    labels.push(`${month}/${day}`);
  }
  return labels;
};

const makeWaveSeries = (
  length: number,
  seed: number,
  base: number,
  wave: number = 0.22,
  noise: number = 0.12,
): number[] =>
  Array.from({ length }, (_, index) => {
    const value =
      base *
      (1 +
        wave * Math.sin(index / 2.4 + seed) +
        noise * Math.sin(index * 1.7 + seed * 3.1));
    return Math.max(1, Math.round(value));
  });

const PERIOD_POINT_COUNTS: Record<'last7' | 'last30' | 'last60' | 'last90', number> = {
  last7: 7,
  last30: 30,
  last60: 60,
  last90: 90,
};

const PERIOD_SEEDS: Record<TrafficPeriodKey, number> = {
  today: 0.4,
  yesterday: 1.6,
  last7: 2.3,
  last30: 3.1,
  last60: 4.2,
  last90: 5.4,
};

export const getTrafficTrend = (
  period: TrafficPeriodKey,
  metric: TrafficMetricKey,
  compare: TrafficCompareKey | null,
): TrafficTrendData => {
  const metricFactor = METRIC_FACTORS[metric];
  const metricShort = getTrafficMetricShort(metric);
  const periodLabel = getTrafficPeriodLabel(period);

  if (period === 'today' || period === 'yesterday') {
    const periodFactor = period === 'yesterday' ? PERIOD_FACTORS.yesterday : 1;
    const current = TODAY_HOURLY_PV.map((value) =>
      Math.max(1, Math.round(value * metricFactor * periodFactor)),
    );
    let compareData: number[] | null = null;
    let compareName = '';
    if (compare === 'prevDay') {
      compareName = '前一日';
      const compareFactor = period === 'yesterday' ? 1.5 : 1;
      compareData = PREV_HOURLY_PV.map((value) =>
        Math.max(1, Math.round(value * metricFactor * compareFactor)),
      );
    } else if (compare === 'prevWeek') {
      compareName = '上周同期';
      compareData = PREV_HOURLY_PV.map((value) =>
        Math.max(1, Math.round(value * metricFactor * 0.92 * periodFactor)),
      );
    }
    return {
      labels: HOUR_LABELS,
      current,
      compare: compareData,
      currentName: `${periodLabel} ${metricShort}`,
      compareName: `${compareName} ${metricShort}`,
    };
  }

  const pointCount = PERIOD_POINT_COUNTS[period];
  const seed = PERIOD_SEEDS[period];
  const dailyBase = 11200 * metricFactor;
  const current = makeWaveSeries(pointCount, seed, dailyBase);
  let compareData: number[] | null = null;
  let compareName = '';
  if (compare === 'prevDay') {
    compareName = '上一个周期';
    compareData = makeWaveSeries(pointCount, seed + 1.4, dailyBase * 0.94, 0.18, 0.1);
  } else if (compare === 'prevWeek') {
    compareName = '上周同期';
    compareData = makeWaveSeries(pointCount, seed + 2.2, dailyBase * 1.05, 0.16, 0.11);
  }
  return {
    labels: buildDateLabels(pointCount, 0),
    current,
    compare: compareData,
    currentName: `${periodLabel} ${metricShort}`,
    compareName: `${compareName} ${metricShort}`,
  };
};
