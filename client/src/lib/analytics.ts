import { logger } from '@lark-apaas/client-toolkit/logger';
import * as analyticsApi from '@client/src/api/analytics';
import type {
  AnalyticsEventRequest,
  AnalyticsEventType,
} from '@shared/api.interface';

const VISITOR_KEY = 'gs_visitor_id_v1';
const SESSION_KEY = 'gs_session_id_v1';
const ATTRIBUTION_KEY = 'gs_attribution_v1';
const SURVEY_SEEN_KEY = 'gs_source_survey_seen_v1';
const SURVEY_ANSWER_KEY = 'gs_source_survey_answer_v1';

export interface Attribution {
  referrer: string;
  utmSource: string;
  utmMedium: string;
  utmCampaign: string;
  landingPage: string;
  capturedAt: string;
}

export interface AnalyticsIdentity {
  visitorId: string;
  sessionId: string;
  isNewVisitor: boolean;
  attribution: Attribution;
}

export interface TrackEventPayload {
  pagePath?: string;
  pageTitle?: string;
  productId?: string;
  productSlug?: string;
  productName?: string;
  valueCents?: number;
  currency?: string;
  orderNumber?: string;
  metadata?: Record<string, string | number | boolean>;
}

const STATIC_PAGE_TITLES: Record<string, string> = {
  '/': 'Home',
  '/shop': 'The Collection',
  '/heritage': 'The Craft',
  '/studio': 'Straw Studio',
  '/cart': 'Shopping Bag',
  '/checkout': 'Checkout',
  '/contact': 'Contact',
};

let lastPageView: { path: string; at: number } | null = null;

function storageGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function storageSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Storage can be unavailable in private browsing; analytics still runs in memory.
  }
}

function sessionGet(key: string): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function sessionSet(key: string, value: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, value);
  } catch {
    // Ignore session storage failures.
  }
}

function createId(prefix: string): string {
  if (typeof window !== 'undefined' && window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `${prefix}-${window.crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function parseAttribution(raw: string | null): Attribution | null {
  if (!raw) return null;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return null;
    const record = parsed as Record<string, unknown>;
    const pick = (key: string): string =>
      typeof record[key] === 'string' ? (record[key] as string) : '';
    return {
      referrer: pick('referrer'),
      utmSource: pick('utmSource'),
      utmMedium: pick('utmMedium'),
      utmCampaign: pick('utmCampaign'),
      landingPage: pick('landingPage') || '/',
      capturedAt: pick('capturedAt'),
    };
  } catch {
    return null;
  }
}

function captureAttribution(): Attribution {
  if (typeof window === 'undefined') {
    return {
      referrer: '',
      utmSource: '',
      utmMedium: '',
      utmCampaign: '',
      landingPage: '/',
      capturedAt: new Date().toISOString(),
    };
  }
  const params = new URLSearchParams(window.location.search);
  return {
    referrer: document.referrer || '',
    utmSource: params.get('utm_source') ?? '',
    utmMedium: params.get('utm_medium') ?? '',
    utmCampaign: params.get('utm_campaign') ?? '',
    landingPage: window.location.pathname || '/',
    capturedAt: new Date().toISOString(),
  };
}

export function ensureIdentity(): AnalyticsIdentity {
  const existingVisitor = storageGet(VISITOR_KEY);
  const visitorId = existingVisitor ?? createId('v');
  if (!existingVisitor) storageSet(VISITOR_KEY, visitorId);

  let sessionId = sessionGet(SESSION_KEY);
  if (!sessionId) {
    sessionId = createId('s');
    sessionSet(SESSION_KEY, sessionId);
  }

  let attribution = parseAttribution(storageGet(ATTRIBUTION_KEY));
  if (!attribution) {
    attribution = captureAttribution();
    storageSet(ATTRIBUTION_KEY, JSON.stringify(attribution));
  }

  return {
    visitorId,
    sessionId,
    isNewVisitor: !existingVisitor,
    attribution,
  };
}

export function getOrCreateVisitorId(): string {
  return ensureIdentity().visitorId;
}

export function resolvePageTitle(pathname: string): string {
  if (STATIC_PAGE_TITLES[pathname]) return STATIC_PAGE_TITLES[pathname];
  if (pathname.startsWith('/shop/')) {
    const slug = pathname.slice('/shop/'.length).replace(/\/$/, '');
    if (!slug) return 'The Collection';
    return slug
      .split('-')
      .filter((part) => part.length > 0)
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
      .join(' ');
  }
  if (pathname.startsWith('/order/')) return 'Order tracking';
  return 'Golden Stalk';
}

export async function trackEvent(
  eventType: AnalyticsEventType,
  payload: TrackEventPayload = {},
): Promise<void> {
  if (typeof window === 'undefined') return;
  try {
    const identity = ensureIdentity();
    const pagePath = payload.pagePath ?? (window.location.pathname || '/');
    const request: AnalyticsEventRequest = {
      visitorId: identity.visitorId,
      sessionId: identity.sessionId,
      eventType,
      pagePath,
      pageTitle: payload.pageTitle ?? resolvePageTitle(pagePath),
      referrer: identity.attribution.referrer || undefined,
      utmSource: identity.attribution.utmSource || undefined,
      utmMedium: identity.attribution.utmMedium || undefined,
      utmCampaign: identity.attribution.utmCampaign || undefined,
      viewportWidth: window.innerWidth,
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      locale: navigator.language,
    };
    if (payload.productId) request.productId = payload.productId;
    if (payload.productSlug) request.productSlug = payload.productSlug;
    if (payload.productName) request.productName = payload.productName;
    if (typeof payload.valueCents === 'number') request.valueCents = payload.valueCents;
    if (payload.currency) request.currency = payload.currency;
    if (payload.orderNumber) request.orderNumber = payload.orderNumber;
    if (payload.metadata) request.metadata = payload.metadata;
    await analyticsApi.trackEvent(request);
  } catch (error) {
    logger.warn('Analytics event was not recorded', {
      eventType,
      message: error instanceof Error ? error.message : String(error),
    });
  }
}

export function trackPageView(pathname: string): void {
  const now = Date.now();
  if (lastPageView && lastPageView.path === pathname && now - lastPageView.at < 900) {
    return;
  }
  lastPageView = { path: pathname, at: now };
  void trackEvent('page_view', {
    pagePath: pathname,
    pageTitle: resolvePageTitle(pathname),
  });
}

export function hasSeenSourceSurvey(): boolean {
  return storageGet(SURVEY_SEEN_KEY) === '1' || Boolean(storageGet(SURVEY_ANSWER_KEY));
}

export function markSourceSurveySeen(): void {
  storageSet(SURVEY_SEEN_KEY, '1');
}

export function getSourceSurveyAnswer(): string | null {
  return storageGet(SURVEY_ANSWER_KEY);
}

export function markSourceSurveyAnswered(sourceKey: string): void {
  storageSet(SURVEY_ANSWER_KEY, sourceKey);
}
