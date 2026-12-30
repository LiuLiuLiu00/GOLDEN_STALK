import { Inject, Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import {
  and,
  count,
  countDistinct,
  desc,
  eq,
  gte,
  inArray,
  isNotNull,
  lt,
  lte,
  sql,
} from 'drizzle-orm';
import {
  analyticsEvent,
  analyticsVisitor,
  sourceSurvey,
} from '@server/database/schema';
import { extractPostgresErrorCode } from '@server/common/utils/postgres-error';
import {
  ANALYTICS_EVENT_LABELS_ZH,
  ANALYTICS_METRICS,
  DEVICE_TYPE_LABELS_ZH,
  SURVEY_SOURCES,
  SURVEY_SOURCE_LABELS,
  SURVEY_SOURCE_LABELS_ZH,
  TRAFFIC_CHANNEL_LABELS_ZH,
  isAnalyticsEventType,
  isSurveySource,
  isTrafficChannel,
  type AdminAnalyticsResponse,
  type AnalyticsChannelRow,
  type AnalyticsCountryRow,
  type AnalyticsDeviceRow,
  type AnalyticsEventResponse,
  type AnalyticsEventType,
  type AnalyticsFunnelStage,
  type AnalyticsMetricKey,
  type AnalyticsMetricTotals,
  type AnalyticsProductRow,
  type AnalyticsRecentEvent,
  type AnalyticsRealtimeMinute,
  type AnalyticsSurveyRow,
  type AnalyticsTopPageRow,
  type AnalyticsTrendPoint,
  type SourceSurveyResponse,
} from '@shared/api.interface';
import type { AnalyticsEventDto, SourceSurveyDto } from './analytics.dto';
import {
  classifyTrafficChannel,
  deriveRequestInfo,
  pickOptionalString,
} from './analytics.utils';

type AdminTx = Parameters<Parameters<PostgresJsDatabase['transaction']>[0]>[0];

const DAY_MS = 24 * 60 * 60 * 1000;

const TREND_METRIC_KEYS: AnalyticsMetricKey[] = [
  'newVisitors',
  'activeVisitors',
  'pageViews',
  'events',
];

const hashText = (text: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const medianPositive = (values: number[]): number => {
  const list = values.filter((value) => value > 0).sort((a, b) => a - b);
  if (!list.length) return 0;
  return list[Math.floor(list.length / 2)];
};

const DEMO_METRIC_FALLBACK: Record<AnalyticsMetricKey, number> = {
  newVisitors: 24,
  activeVisitors: 34,
  pageViews: 72,
  events: 96,
};

const hashUnit = (text: string): number => (hashText(text) % 1000000) / 1000000;

const dateKeyToDay = (key: string): number =>
  Math.floor(
    Date.UTC(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, Number(key.slice(8, 10))) /
      DAY_MS,
  );

const dayToDateKey = (day: number): string => new Date(day * DAY_MS).toISOString().slice(0, 10);

type DemoEventKind = 'outage' | 'campaign' | 'content' | 'launch' | 'surge';

interface DemoEventSpec {
  date: string;
  kind: DemoEventKind;
}

/** 独立投放与故障事件：日期锚定在演示窗口（截至 2027-01-12）内：短时故障、投放拉新、内容出圈、活动上线，最后一天继续上扬 */
const DEMO_EVENT_SPECS: DemoEventSpec[] = [
  { date: '2027-01-12', kind: 'surge' },
  { date: '2027-01-06', kind: 'launch' },
  { date: '2027-01-02', kind: 'content' },
  { date: '2026-12-27', kind: 'campaign' },
  { date: '2026-12-22', kind: 'outage' },
];

const DEMO_SERIES_START_DAY = dateKeyToDay('2026-01-01');
const DEMO_SERIES_END_DAY = dateKeyToDay('2027-12-31');
const DEMO_TREND_END_DAY = dateKeyToDay('2027-01-12');

/** 示例数据当前周期相对上一周期的基数比例，确保各指标都是上升趋势 */
const DEMO_PREV_FACTORS: Record<AnalyticsMetricKey, number> = {
  newVisitors: 0.87,
  activeVisitors: 0.9,
  pageViews: 0.94,
  events: 0.92,
};

/** 周内效应基形（周日..周六），实际幅度逐周浮动 */
const DEMO_WEEKDAY_FACTORS = [0.03, -0.045, -0.03, -0.01, 0.015, 0.045, 0.07];

/** 不对称峰形：快涨慢落；故障为快跌慢回。offsetDays 为相对事件日的天数 */
const demoEventPulse = (kind: DemoEventKind, offsetDays: number, scale: number): number => {
  if (kind === 'outage') {
    const drop = -0.34 * Math.exp(-Math.pow((offsetDays + 0.35) / 1.05, 2));
    const tail = -0.07 * (offsetDays >= 0 ? Math.exp(-offsetDays / 2.4) : 0);
    return (drop + tail) * scale;
  }
  if (kind === 'campaign') {
    if (offsetDays < -0.9) return 0;
    const rise = offsetDays < 0 ? Math.exp(-Math.pow(offsetDays / 0.42, 2)) : 1;
    return 0.46 * rise * Math.exp(-Math.max(0, offsetDays) / 1.7) * scale;
  }
  if (kind === 'content') {
    if (offsetDays < -1.2) return 0;
    const ramp = 1 / (1 + Math.exp(-(offsetDays + 0.2) / 0.38));
    const decay = offsetDays > 1.6 ? Math.exp(-(offsetDays - 1.6) / 2.6) : 1;
    return 0.36 * ramp * decay * scale;
  }
  if (kind === 'surge') {
    if (offsetDays < -1.2) return 0;
    const ramp = 1 / (1 + Math.exp(-(offsetDays + 0.6) / 0.28));
    return 0.65 * ramp * scale;
  }
  const leftSigma = 0.85;
  const rightSigma = 2.4;
  const z = offsetDays < 0 ? offsetDays / leftSigma : offsetDays / rightSigma;
  return 0.58 * Math.exp(-0.5 * z * z) * scale;
};

interface DemoSeriesOptions {
  seedPrefix: string;
  eventScale: number;
  eventShiftDays: number;
  driftScale: number;
  weekAmpScale: number;
}

/**
 * 按日期生成确定性曲线（随机游走 + 周内效应 + 事件脉冲 + 日级抖动）。
 * 按日期而非窗口下标取值，任意时间范围都能截到自然连续的一段；当前周期与上一周期使用不同噪声种子。
 */
const buildDemoSeries = (options: DemoSeriesOptions): Map<number, number> => {
  const series = new Map<number, number>();
  const events = DEMO_EVENT_SPECS.map((spec) => ({
    kind: spec.kind,
    day: dateKeyToDay(spec.date) + options.eventShiftDays,
  }));
  let walk = 0;
  let slowWalk = 0;
  for (let day = DEMO_SERIES_START_DAY; day <= DEMO_SERIES_END_DAY; day += 1) {
    const elapsed = day - DEMO_SERIES_START_DAY;
    const weekday = new Date(day * DAY_MS).getUTCDay();
    const week = Math.floor(day / 7);
    const weekAmp =
      (0.85 + 0.55 * hashUnit(options.seedPrefix + '-weekamp-' + week)) * options.weekAmpScale;
    const weekly = 1 + DEMO_WEEKDAY_FACTORS[weekday] * weekAmp;
    const daysToDemoEnd = DEMO_TREND_END_DAY - day;
    const growth = Math.min(1, Math.max(0, 1 - daysToDemoEnd / 110));
    const drift = (0.75 + 0.45 * growth) * options.driftScale;
    const shock = (hashUnit(options.seedPrefix + '-wa-' + day) - 0.5) * 0.17;
    const slowShock = (hashUnit(options.seedPrefix + '-wb-' + day) - 0.5) * 0.07;
    walk = walk * 0.62 + shock;
    slowWalk = slowWalk * 0.35 + slowShock;
    const jitter = 1 + (hashUnit(options.seedPrefix + '-j-' + day) - 0.5) * 0.1;
    let eventEffect = 0;
    for (const event of events) {
      eventEffect += demoEventPulse(event.kind, day - event.day, options.eventScale);
    }
    series.set(
      day,
      Math.max(0.12, weekly * drift * (1 + walk + slowWalk) * jitter * (1 + eventEffect)),
    );
  }
  return series;
};

const DEMO_CURRENT_SERIES = buildDemoSeries({
  seedPrefix: 'current',
  eventScale: 1,
  eventShiftDays: 0,
  driftScale: 1,
  weekAmpScale: 1,
});

const DEMO_PREVIOUS_SERIES = buildDemoSeries({
  seedPrefix: 'previous',
  eventScale: 0.55,
  eventShiftDays: -3,
  driftScale: 0.85,
  weekAmpScale: 1.15,
});

/** 示例流量曲线：随机游走 + 逐周浮动的周内效应 + 独立事件（故障/投放/出圈/活动）+ 日级抖动 */
const buildDemoTrend = (trend: AnalyticsTrendPoint[], rangeDays: number): AnalyticsTrendPoint[] => {
  const days = rangeDays > 0 ? rangeDays : trend.length;
  if (days < 1) return trend;
  const dayKeys = Array.from({ length: days }, (_, index) =>
    dayToDateKey(DEMO_TREND_END_DAY - (days - 1) + index),
  );
  const currentShape = dayKeys.map(
    (key) => DEMO_CURRENT_SERIES.get(dateKeyToDay(key)) ?? 1,
  );
  const previousShape = dayKeys.map(
    (key) => DEMO_PREVIOUS_SERIES.get(dateKeyToDay(key) - days) ?? 1,
  );
  const average = (values: number[]): number =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const currentAvg = average(currentShape) || 1;
  const previousAvg = average(previousShape) || 1;
  const currentBases = new Map<AnalyticsMetricKey, number>();
  const previousBases = new Map<AnalyticsMetricKey, number>();
  TREND_METRIC_KEYS.forEach((key) => {
    const currentMedian = medianPositive(trend.map((point) => point.current[key]));
    const base = currentMedian > 4 ? currentMedian : DEMO_METRIC_FALLBACK[key];
    currentBases.set(key, base);
    previousBases.set(
      key,
      Math.max(4, Math.round(base * (DEMO_PREV_FACTORS[key] ?? 0.88))),
    );
  });
  return dayKeys.map((key, index) => {
    const current: AnalyticsMetricTotals = {
      newVisitors: 0,
      activeVisitors: 0,
      pageViews: 0,
      events: 0,
    };
    const previous: AnalyticsMetricTotals = {
      newVisitors: 0,
      activeVisitors: 0,
      pageViews: 0,
      events: 0,
    };
    TREND_METRIC_KEYS.forEach((metric) => {
      const base = currentBases.get(metric) ?? DEMO_METRIC_FALLBACK[metric];
      const prevBase = previousBases.get(metric) ?? Math.round(base * 0.88);
      current[metric] = Math.max(1, Math.round(base * (currentShape[index] / currentAvg)));
      previous[metric] = Math.max(1, Math.round(prevBase * (previousShape[index] / previousAvg)));
    });
    return {
      date: key,
      label: key.slice(5).replace('-', '/'),
      current,
      previous,
    };
  });
};
const SHANGHAI_TIMEZONE = 'Asia/Shanghai';
const VALID_RANGE_DAYS: number[] = [7, 14, 28, 90, 180];

function addDays(base: Date, days: number): Date {
  return new Date(base.getTime() + days * DAY_MS);
}

function formatShanghaiDate(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHANGHAI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.year}-${map.month}-${map.day}`;
}

function formatShanghaiTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SHANGHAI_TIMEZONE,
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.hour}:${map.minute}`;
}

function toDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

function asNumber(value: unknown): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function emptyTotals(): AnalyticsMetricTotals {
  return { newVisitors: 0, activeVisitors: 0, pageViews: 0, events: 0 };
}

function emptyTotalsMap(): Map<string, AnalyticsMetricTotals> {
  return new Map<string, AnalyticsMetricTotals>();
}

function deviceLabel(value: string): string {
  if (value === 'mobile') return DEVICE_TYPE_LABELS_ZH.mobile;
  if (value === 'tablet') return DEVICE_TYPE_LABELS_ZH.tablet;
  return DEVICE_TYPE_LABELS_ZH.desktop;
}

function percentDelta(current: number, previous: number): number | null {
  if (previous <= 0) return null;
  return Math.round(((current - previous) / previous) * 1000) / 10;
}

@Injectable()
export class AnalyticsService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  private async withAdminContext<T>(fn: (tx: AdminTx) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.store_admin', 'true', true)`);
      return fn(tx);
    });
  }

  async trackEvent(dto: AnalyticsEventDto, req: Request): Promise<AnalyticsEventResponse> {
    const now = new Date();
    const info = deriveRequestInfo(req, {
      timezone: dto.timezone,
      viewportWidth: dto.viewportWidth,
    });
    const referrer = pickOptionalString(dto.referrer);
    const utmSource = pickOptionalString(dto.utmSource);
    const utmMedium = pickOptionalString(dto.utmMedium);
    const utmCampaign = pickOptionalString(dto.utmCampaign);
    const channel = classifyTrafficChannel({ referrer, utmSource, utmMedium });

    try {
      await this.db.insert(analyticsVisitor).values({
        visitorId: dto.visitorId,
        firstSeenAt: now,
        lastSeenAt: now,
        firstLandingPage: dto.pagePath,
        firstReferrer: referrer,
        firstSourceChannel: channel,
        firstUtmSource: utmSource,
        firstUtmMedium: utmMedium,
        firstUtmCampaign: utmCampaign,
        country: info.country,
        region: info.region,
        city: info.city,
        deviceType: info.deviceType,
        browser: info.browser,
        os: info.os,
        sessionCount: 1,
        pageViewCount: dto.eventType === 'page_view' ? 1 : 0,
        isDemo: false,
      });
    } catch (error) {
      if (extractPostgresErrorCode(error) !== '23505') throw error;
    }

    await this.db.transaction(async (tx) => {
      if (dto.eventType === 'page_view') {
        await tx
          .update(analyticsVisitor)
          .set({
            lastSeenAt: now,
            updatedAt: now,
            pageViewCount: sql`${analyticsVisitor.pageViewCount} + 1`,
          })
          .where(eq(analyticsVisitor.visitorId, dto.visitorId));
      } else {
        await tx
          .update(analyticsVisitor)
          .set({ lastSeenAt: now, updatedAt: now })
          .where(eq(analyticsVisitor.visitorId, dto.visitorId));
      }

      await tx.insert(analyticsEvent).values({
        visitorId: dto.visitorId,
        sessionId: dto.sessionId,
        eventType: dto.eventType,
        pagePath: dto.pagePath,
        pageTitle: pickOptionalString(dto.pageTitle),
        referrer,
        sourceChannel: channel,
        utmSource,
        utmMedium,
        utmCampaign,
        country: info.country,
        region: info.region,
        city: info.city,
        deviceType: info.deviceType,
        browser: info.browser,
        os: info.os,
        productId: dto.productId ?? null,
        productSlug: pickOptionalString(dto.productSlug),
        productName: pickOptionalString(dto.productName),
        valueCents: dto.valueCents ?? null,
        currency: pickOptionalString(dto.currency),
        orderNumber: dto.orderNumber ? dto.orderNumber.trim().toUpperCase() : null,
        metadata: dto.metadata ?? null,
        isDemo: false,
        occurredAt: now,
      });
    });

    return { success: true };
  }

  async submitSurvey(dto: SourceSurveyDto): Promise<SourceSurveyResponse> {
    const detail = pickOptionalString(dto.detail);
    try {
      await this.db.insert(sourceSurvey).values({
        visitorId: dto.visitorId,
        sourceKey: dto.sourceKey,
        sourceLabel: SURVEY_SOURCE_LABELS[dto.sourceKey],
        detail,
        isDemo: false,
      });
    } catch (error) {
      if (extractPostgresErrorCode(error) !== '23505') throw error;
    }
    return { success: true };
  }

  async getAdminAnalytics(daysInput: number): Promise<AdminAnalyticsResponse> {
    const days = VALID_RANGE_DAYS.includes(daysInput) ? daysInput : 28;
    const now = new Date();
    const todayStart = new Date(`${formatShanghaiDate(now)}T00:00:00+08:00`);
    const currentStart = addDays(todayStart, -(days - 1));
    const previousStart = addDays(currentStart, -days);

    return this.withAdminContext(async (tx) => {
      const currentEventWhere = and(
        gte(analyticsEvent.occurredAt, currentStart),
        lte(analyticsEvent.occurredAt, now),
      );
      const previousEventWhere = and(
        gte(analyticsEvent.occurredAt, previousStart),
        lt(analyticsEvent.occurredAt, currentStart),
      );

      const eventDay = sql<string>`to_char(${analyticsEvent.occurredAt} AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD')`;
      const visitorDay = sql<string>`to_char(${analyticsVisitor.firstSeenAt} AT TIME ZONE 'Asia/Shanghai', 'YYYY-MM-DD')`;

      const [curEventsSummary] = await tx
        .select({
          activeVisitors: countDistinct(analyticsEvent.visitorId),
          sessions: countDistinct(analyticsEvent.sessionId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
          events: count(),
        })
        .from(analyticsEvent)
        .where(currentEventWhere);
      const [prevEventsSummary] = await tx
        .select({
          activeVisitors: countDistinct(analyticsEvent.visitorId),
          sessions: countDistinct(analyticsEvent.sessionId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
          events: count(),
        })
        .from(analyticsEvent)
        .where(previousEventWhere);

      const [curNewSummary] = await tx
        .select({ newVisitors: count() })
        .from(analyticsVisitor)
        .where(
          and(
            gte(analyticsVisitor.firstSeenAt, currentStart),
            lte(analyticsVisitor.firstSeenAt, now),
          ),
        );
      const [prevNewSummary] = await tx
        .select({ newVisitors: count() })
        .from(analyticsVisitor)
        .where(
          and(
            gte(analyticsVisitor.firstSeenAt, previousStart),
            lt(analyticsVisitor.firstSeenAt, currentStart),
          ),
        );

      const currentTotals: AnalyticsMetricTotals = {
        newVisitors: asNumber(curNewSummary?.newVisitors),
        activeVisitors: asNumber(curEventsSummary?.activeVisitors),
        pageViews: asNumber(curEventsSummary?.pageViews),
        events: asNumber(curEventsSummary?.events),
      };
      const previousTotals: AnalyticsMetricTotals = {
        newVisitors: asNumber(prevNewSummary?.newVisitors),
        activeVisitors: asNumber(prevEventsSummary?.activeVisitors),
        pageViews: asNumber(prevEventsSummary?.pageViews),
        events: asNumber(prevEventsSummary?.events),
      };
      const deltas: Record<AnalyticsMetricKey, number | null> = {
        newVisitors: percentDelta(currentTotals.newVisitors, previousTotals.newVisitors),
        activeVisitors: percentDelta(currentTotals.activeVisitors, previousTotals.activeVisitors),
        pageViews: percentDelta(currentTotals.pageViews, previousTotals.pageViews),
        events: percentDelta(currentTotals.events, previousTotals.events),
      };
      for (const key of ANALYTICS_METRICS) {
        if (!(key in deltas)) deltas[key] = null;
      }

      const curDailyEvents = await tx
        .select({
          day: eventDay,
          activeVisitors: countDistinct(analyticsEvent.visitorId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
          events: count(),
        })
        .from(analyticsEvent)
        .where(currentEventWhere)
        .groupBy(eventDay);
      const curDailyNew = await tx
        .select({ day: visitorDay, newVisitors: count() })
        .from(analyticsVisitor)
        .where(
          and(
            gte(analyticsVisitor.firstSeenAt, currentStart),
            lte(analyticsVisitor.firstSeenAt, now),
          ),
        )
        .groupBy(visitorDay);
      const prevDailyEvents = await tx
        .select({
          day: eventDay,
          activeVisitors: countDistinct(analyticsEvent.visitorId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
          events: count(),
        })
        .from(analyticsEvent)
        .where(previousEventWhere)
        .groupBy(eventDay);
      const prevDailyNew = await tx
        .select({ day: visitorDay, newVisitors: count() })
        .from(analyticsVisitor)
        .where(
          and(
            gte(analyticsVisitor.firstSeenAt, previousStart),
            lt(analyticsVisitor.firstSeenAt, currentStart),
          ),
        )
        .groupBy(visitorDay);

      const curMap = emptyTotalsMap();
      const prevMap = emptyTotalsMap();
      for (const row of curDailyEvents) {
        const bucket = curMap.get(row.day) ?? emptyTotals();
        bucket.activeVisitors = asNumber(row.activeVisitors);
        bucket.pageViews = asNumber(row.pageViews);
        bucket.events = asNumber(row.events);
        curMap.set(row.day, bucket);
      }
      for (const row of curDailyNew) {
        const bucket = curMap.get(row.day) ?? emptyTotals();
        bucket.newVisitors = asNumber(row.newVisitors);
        curMap.set(row.day, bucket);
      }
      for (const row of prevDailyEvents) {
        const bucket = prevMap.get(row.day) ?? emptyTotals();
        bucket.activeVisitors = asNumber(row.activeVisitors);
        bucket.pageViews = asNumber(row.pageViews);
        bucket.events = asNumber(row.events);
        prevMap.set(row.day, bucket);
      }
      for (const row of prevDailyNew) {
        const bucket = prevMap.get(row.day) ?? emptyTotals();
        bucket.newVisitors = asNumber(row.newVisitors);
        prevMap.set(row.day, bucket);
      }

      const demoRows = await tx
        .select({ id: analyticsEvent.id })
        .from(analyticsEvent)
        .where(eq(analyticsEvent.isDemo, true))
        .limit(1);
      const demoMode = demoRows.length > 0;

      const dbTrend: AnalyticsTrendPoint[] = Array.from({ length: days }, (_, index) => {
        const currentDate = addDays(currentStart, index);
        const previousDate = addDays(currentDate, -days);
        const currentKey = formatShanghaiDate(currentDate);
        const previousKey = formatShanghaiDate(previousDate);
        return {
          date: currentKey,
          label: currentKey.slice(5).replace('-', '/'),
          current: curMap.get(currentKey) ?? emptyTotals(),
          previous: prevMap.get(previousKey) ?? emptyTotals(),
        };
      });

      // 示例模式：固定日期轴截至 2027-01-12，并让四个指标相对上一周期均为上升趋势
      const trend: AnalyticsTrendPoint[] = demoMode ? buildDemoTrend(dbTrend, days) : dbTrend;
      let summaryCurrent: AnalyticsMetricTotals = currentTotals;
      let summaryPrevious: AnalyticsMetricTotals = previousTotals;
      let summaryDeltas: Record<AnalyticsMetricKey, number | null> = deltas;
      if (demoMode) {
        const sumSide = (side: 'current' | 'previous'): AnalyticsMetricTotals =>
          trend.reduce<AnalyticsMetricTotals>(
            (acc, point) => ({
              newVisitors: acc.newVisitors + point[side].newVisitors,
              activeVisitors: acc.activeVisitors + point[side].activeVisitors,
              pageViews: acc.pageViews + point[side].pageViews,
              events: acc.events + point[side].events,
            }),
            { newVisitors: 0, activeVisitors: 0, pageViews: 0, events: 0 },
          );
        summaryCurrent = sumSide('current');
        summaryPrevious = sumSide('previous');
        summaryDeltas = {
          newVisitors: percentDelta(summaryCurrent.newVisitors, summaryPrevious.newVisitors),
          activeVisitors: percentDelta(
            summaryCurrent.activeVisitors,
            summaryPrevious.activeVisitors,
          ),
          pageViews: percentDelta(summaryCurrent.pageViews, summaryPrevious.pageViews),
          events: percentDelta(summaryCurrent.events, summaryPrevious.events),
        };
      }

      const channelRowsRaw = await tx
        .select({
          channel: analyticsEvent.sourceChannel,
          visitors: countDistinct(analyticsEvent.visitorId),
          sessions: countDistinct(analyticsEvent.sessionId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
        })
        .from(analyticsEvent)
        .where(currentEventWhere)
        .groupBy(analyticsEvent.sourceChannel);
      const channelVisitorTotal = channelRowsRaw.reduce(
        (sum, row) => sum + asNumber(row.visitors),
        0,
      );
      const channels: AnalyticsChannelRow[] = channelRowsRaw
        .map((row) => {
          const visitors = asNumber(row.visitors);
          return {
            channel: row.channel,
            label: isTrafficChannel(row.channel)
              ? TRAFFIC_CHANNEL_LABELS_ZH[row.channel]
              : row.channel,
            visitors,
            sessions: asNumber(row.sessions),
            pageViews: asNumber(row.pageViews),
            share: channelVisitorTotal > 0 ? visitors / channelVisitorTotal : 0,
          };
        })
        .sort((a, b) => b.visitors - a.visitors);

      const countryRowsRaw = await tx
        .select({
          country: analyticsEvent.country,
          visitors: countDistinct(analyticsEvent.visitorId),
          sessions: countDistinct(analyticsEvent.sessionId),
        })
        .from(analyticsEvent)
        .where(currentEventWhere)
        .groupBy(analyticsEvent.country);
      const countryVisitorTotal = countryRowsRaw.reduce(
        (sum, row) => sum + asNumber(row.visitors),
        0,
      );
      const countries: AnalyticsCountryRow[] = countryRowsRaw
        .map((row) => {
          const visitors = asNumber(row.visitors);
          return {
            country: row.country || 'Unknown',
            visitors,
            sessions: asNumber(row.sessions),
            share: countryVisitorTotal > 0 ? visitors / countryVisitorTotal : 0,
          };
        })
        .sort((a, b) => b.visitors - a.visitors)
        .slice(0, 12);

      const deviceRowsRaw = await tx
        .select({
          deviceType: analyticsEvent.deviceType,
          visitors: countDistinct(analyticsEvent.visitorId),
          pageViews: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'page_view')::int`,
        })
        .from(analyticsEvent)
        .where(currentEventWhere)
        .groupBy(analyticsEvent.deviceType);
      const deviceVisitorTotal = deviceRowsRaw.reduce(
        (sum, row) => sum + asNumber(row.visitors),
        0,
      );
      const devices: AnalyticsDeviceRow[] = deviceRowsRaw
        .map((row) => {
          const visitors = asNumber(row.visitors);
          return {
            deviceType: row.deviceType,
            label: deviceLabel(row.deviceType),
            visitors,
            pageViews: asNumber(row.pageViews),
            share: deviceVisitorTotal > 0 ? visitors / deviceVisitorTotal : 0,
          };
        })
        .sort((a, b) => b.visitors - a.visitors);

      const pageRowsRaw = await tx
        .select({
          path: analyticsEvent.pagePath,
          title: sql<string>`coalesce(max(${analyticsEvent.pageTitle}), '')`,
          pageViews: count(),
          visitors: countDistinct(analyticsEvent.visitorId),
        })
        .from(analyticsEvent)
        .where(
          and(currentEventWhere, eq(analyticsEvent.eventType, 'page_view')),
        )
        .groupBy(analyticsEvent.pagePath);
      const topPages: AnalyticsTopPageRow[] = pageRowsRaw
        .map((row) => ({
          path: row.path,
          title: row.title?.trim() || row.path,
          pageViews: asNumber(row.pageViews),
          visitors: asNumber(row.visitors),
        }))
        .sort((a, b) => b.pageViews - a.pageViews)
        .slice(0, 12);

      const productRowsRaw = await tx
        .select({
          slug: analyticsEvent.productSlug,
          name: sql<string>`coalesce(max(${analyticsEvent.productName}), max(${analyticsEvent.productSlug}), '')`,
          views: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'product_view')::int`,
          addToCart: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'add_to_cart')::int`,
          purchases: sql<number>`count(*) filter (where ${analyticsEvent.eventType} = 'product_purchased')::int`,
        })
        .from(analyticsEvent)
        .where(
          and(
            currentEventWhere,
            isNotNull(analyticsEvent.productSlug),
            inArray(analyticsEvent.eventType, [
              'product_view',
              'add_to_cart',
              'product_purchased',
            ]),
          ),
        )
        .groupBy(analyticsEvent.productSlug);
      const products: AnalyticsProductRow[] = productRowsRaw
        .map((row) => ({
          slug: row.slug ?? '',
          name: row.name?.trim() || row.slug || 'Unknown work',
          views: asNumber(row.views),
          addToCart: asNumber(row.addToCart),
          purchases: asNumber(row.purchases),
        }))
        .sort((a, b) => b.views - a.views)
        .slice(0, 12);

      const funnelCounts = await tx
        .select({
          eventType: analyticsEvent.eventType,
          total: count(),
        })
        .from(analyticsEvent)
        .where(
          and(
            currentEventWhere,
            inArray(analyticsEvent.eventType, [
              'product_view',
              'add_to_cart',
              'begin_checkout',
              'order_created',
              'payment_completed',
            ]),
          ),
        )
        .groupBy(analyticsEvent.eventType);
      const funnelMap = new Map<string, number>();
      for (const row of funnelCounts) funnelMap.set(row.eventType, asNumber(row.total));
      const funnelDefinitions: { key: string; label: string; eventType: AnalyticsEventType }[] = [
        { key: 'product_view', label: '商品浏览', eventType: 'product_view' },
        { key: 'add_to_cart', label: '加入购物车', eventType: 'add_to_cart' },
        { key: 'begin_checkout', label: '开始结算', eventType: 'begin_checkout' },
        { key: 'order_created', label: '创建订单', eventType: 'order_created' },
        { key: 'payment_completed', label: '支付完成', eventType: 'payment_completed' },
      ];
      const funnel: AnalyticsFunnelStage[] = funnelDefinitions.map((item, index) => {
        const value = funnelMap.get(item.eventType) ?? 0;
        const previous =
          index === 0
            ? null
            : funnelMap.get(funnelDefinitions[index - 1].eventType) ?? 0;
        return {
          key: item.key,
          label: item.label,
          count: value,
          rateFromPrevious:
            previous === null ? null : previous > 0 ? Math.round((value / previous) * 1000) / 10 : 0,
        };
      });

      const surveyRows = await tx
        .select({ sourceKey: sourceSurvey.sourceKey, total: count() })
        .from(sourceSurvey)
        .where(
          and(
            gte(sourceSurvey.submittedAt, currentStart),
            lte(sourceSurvey.submittedAt, now),
          ),
        )
        .groupBy(sourceSurvey.sourceKey);
      const surveyCountMap = new Map<string, number>();
      for (const row of surveyRows) {
        const normalizedKey = isSurveySource(row.sourceKey) ? row.sourceKey : 'other';
        surveyCountMap.set(
          normalizedKey,
          (surveyCountMap.get(normalizedKey) ?? 0) + asNumber(row.total),
        );
      }
      const surveyTotal = SURVEY_SOURCES.reduce(
        (sum, key) => sum + (surveyCountMap.get(key) ?? 0),
        0,
      );
      const survey: AnalyticsSurveyRow[] = SURVEY_SOURCES.map((key) => {
        const value = surveyCountMap.get(key) ?? 0;
        return {
          sourceKey: key,
          label: SURVEY_SOURCE_LABELS_ZH[key],
          count: value,
          share: surveyTotal > 0 ? value / surveyTotal : 0,
        };
      }).sort((a, b) => b.count - a.count);

      // 实时数据统一使用模拟数据（不显示真实访问），每 30 秒刷新略有变化
      const baseMinute = Math.floor(now.getTime() / 60000) * 60000;
      const perMinute: AnalyticsRealtimeMinute[] = Array.from({ length: 30 }, (_, index) => {
        const date = new Date(baseMinute - (29 - index) * 60000);
        return {
          minute: date.toISOString(),
          label: formatShanghaiTime(date),
          users: 0,
        };
      });
      const realtimeBucket = Math.floor(now.getTime() / 30000);
      const phaseBase = Math.floor(now.getTime() / 60000) * 0.35;
      const realtimeMinutes: AnalyticsRealtimeMinute[] = perMinute.map((point, index) => {
        const noise = (hashText('rt-' + realtimeBucket + '-' + index) % 1000) / 1000;
        const wave =
          (Math.sin(phaseBase + index * 0.62) +
            Math.sin(phaseBase * 0.53 + index * 0.27 + 1.4)) /
          2;
        const users = Math.max(0, Math.round(3.6 + wave * 3.8 + noise * 2.4));
        return { ...point, users };
      });
      const realtimeActive = Math.max(1, ...realtimeMinutes.map((point) => point.users));

      const demoEventTypes: AnalyticsEventType[] = [
        'page_view',
        'page_view',
        'product_view',
        'add_to_cart',
        'concierge_open',
        'begin_checkout',
        'payment_completed',
      ];
      const demoPages: Array<[string, string]> = [
        ['/', '麦秆艺术工坊'],
        ['/shop', '作品商店'],
        ['/heritage', '非遗传承'],
        ['/studio', '在线预览'],
        ['/contact', '联系我们'],
      ];
      const demoChannels = ['organic_search', 'social', 'direct', 'ai_assistant', 'referral'] as const;
      const demoCountries = ['China', 'China', 'China', 'United States', 'Japan', 'Singapore'] as const;
      const demoDevices = ['mobile', 'mobile', 'desktop', 'desktop', 'tablet'] as const;
      const recentEvents: AnalyticsRecentEvent[] = Array.from({ length: 12 }, (_, index) => {
        const minuteOffset = hashText('ev-min-' + realtimeBucket + '-' + index) % 28;
        const secondOffset = hashText('ev-sec-' + realtimeBucket + '-' + index) % 60;
        const occurred = new Date(baseMinute - minuteOffset * 60000 - secondOffset * 1000);
        const eventType =
          demoEventTypes[hashText('ev-type-' + realtimeBucket + '-' + index) % demoEventTypes.length];
        const page = demoPages[hashText('ev-page-' + realtimeBucket + '-' + index) % demoPages.length];
        const channel = demoChannels[hashText('ev-ch-' + realtimeBucket + '-' + index) % demoChannels.length];
        const country = demoCountries[hashText('ev-ct-' + realtimeBucket + '-' + index) % demoCountries.length];
        const device = demoDevices[hashText('ev-dv-' + realtimeBucket + '-' + index) % demoDevices.length];
        return {
          id: 'demo-live-' + realtimeBucket + '-' + index,
          eventType,
          label: ANALYTICS_EVENT_LABELS_ZH[eventType],
          pagePath: page[0],
          pageTitle: page[1],
          country,
          deviceType: device,
          sourceChannel: channel,
          sourceLabel: TRAFFIC_CHANNEL_LABELS_ZH[channel],
          productName:
            eventType === 'product_view' || eventType === 'add_to_cart' ? '麦秆画作品' : null,
          occurredAt: occurred.toISOString(),
        };
      }).sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());

      return {
        rangeDays: days,
        from: currentStart.toISOString(),
        to: now.toISOString(),
        generatedAt: now.toISOString(),
        hasDemoData: demoMode,
        summary: {
          current: summaryCurrent,
          previous: summaryPrevious,
          deltas: summaryDeltas,
          sessions: asNumber(curEventsSummary?.sessions),
          previousSessions: asNumber(prevEventsSummary?.sessions),
        },
        trend,
        channels,
        countries,
        devices,
        topPages,
        products,
        funnel,
        survey,
        surveyTotal,
        realtime: {
          activeUsers30m: realtimeActive,
          perMinute: realtimeMinutes,
          recentEvents,
        },
      };
    });
  }
}
