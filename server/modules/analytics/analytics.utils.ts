import type { Request } from 'express';
import type { DeviceType, TrafficChannel } from '@shared/api.interface';

export interface DerivedRequestInfo {
  country: string;
  region: string | null;
  city: string | null;
  deviceType: DeviceType;
  browser: string | null;
  os: string | null;
}

const COUNTRY_BY_CODE: Record<string, string> = {
  US: 'United States',
  GB: 'United Kingdom',
  UK: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  SE: 'Sweden',
  JP: 'Japan',
  SG: 'Singapore',
  NL: 'Netherlands',
  CH: 'Switzerland',
  AE: 'United Arab Emirates',
  CN: 'China',
  HK: 'Hong Kong SAR',
  TW: 'Taiwan',
  KR: 'South Korea',
  IN: 'India',
  IT: 'Italy',
  ES: 'Spain',
  BR: 'Brazil',
  MX: 'Mexico',
  NZ: 'New Zealand',
  IE: 'Ireland',
  DK: 'Denmark',
  NO: 'Norway',
  FI: 'Finland',
  BE: 'Belgium',
  AT: 'Austria',
  PT: 'Portugal',
  PL: 'Poland',
  ZA: 'South Africa',
};

const COUNTRY_BY_TIMEZONE: Record<string, string> = {
  'Asia/Shanghai': 'China',
  'Asia/Chongqing': 'China',
  'Asia/Harbin': 'China',
  'Asia/Hong_Kong': 'Hong Kong SAR',
  'Asia/Macau': 'Macau SAR',
  'Asia/Taipei': 'Taiwan',
  'Asia/Tokyo': 'Japan',
  'Asia/Seoul': 'South Korea',
  'Asia/Singapore': 'Singapore',
  'Asia/Bangkok': 'Thailand',
  'Asia/Kuala_Lumpur': 'Malaysia',
  'Asia/Jakarta': 'Indonesia',
  'Asia/Manila': 'Philippines',
  'Asia/Kolkata': 'India',
  'Asia/Calcutta': 'India',
  'Asia/Dubai': 'United Arab Emirates',
  'Asia/Jerusalem': 'Israel',
  'Europe/London': 'United Kingdom',
  'Europe/Paris': 'France',
  'Europe/Berlin': 'Germany',
  'Europe/Madrid': 'Spain',
  'Europe/Rome': 'Italy',
  'Europe/Amsterdam': 'Netherlands',
  'Europe/Stockholm': 'Sweden',
  'Europe/Oslo': 'Norway',
  'Europe/Copenhagen': 'Denmark',
  'Europe/Helsinki': 'Finland',
  'Europe/Zurich': 'Switzerland',
  'Europe/Vienna': 'Austria',
  'Europe/Brussels': 'Belgium',
  'Europe/Lisbon': 'Portugal',
  'Europe/Dublin': 'Ireland',
  'Europe/Warsaw': 'Poland',
  'Europe/Moscow': 'Russia',
  'America/New_York': 'United States',
  'America/Chicago': 'United States',
  'America/Denver': 'United States',
  'America/Phoenix': 'United States',
  'America/Los_Angeles': 'United States',
  'Pacific/Honolulu': 'United States',
  'America/Toronto': 'Canada',
  'America/Vancouver': 'Canada',
  'America/Montreal': 'Canada',
  'America/Mexico_City': 'Mexico',
  'America/Sao_Paulo': 'Brazil',
  'America/Buenos_Aires': 'Argentina',
  'America/Santiago': 'Chile',
  'America/Bogota': 'Colombia',
  'Australia/Sydney': 'Australia',
  'Australia/Melbourne': 'Australia',
  'Australia/Brisbane': 'Australia',
  'Australia/Perth': 'Australia',
  'Pacific/Auckland': 'New Zealand',
  'Africa/Johannesburg': 'South Africa',
  'Africa/Lagos': 'Nigeria',
  'Africa/Nairobi': 'Kenya',
  'Africa/Cairo': 'Egypt',
};

const SOCIAL_HOSTS: string[] = [
  'instagram.com',
  'pinterest.com',
  'tiktok.com',
  'facebook.com',
  'fb.com',
  'x.com',
  'twitter.com',
  'youtube.com',
  'reddit.com',
  'linkedin.com',
  'xiaohongshu.com',
  'douyin.com',
];

const AI_HOSTS: string[] = [
  'chatgpt.com',
  'chat.openai.com',
  'perplexity.ai',
  'claude.ai',
  'gemini.google.com',
  'copilot.microsoft.com',
  'doubao.com',
  'kimi.com',
];

const SEARCH_HOSTS: string[] = [
  'google.',
  'bing.com',
  'duckduckgo.com',
  'yahoo.com',
  'baidu.com',
  'yandex.',
  'ecosia.org',
];

const EMAIL_HOSTS: string[] = ['mail.', 'mailchimp.com', 'beehiiv.com', 'substack.com', 'convertkit.com'];

function headerValue(req: Request, names: string[]): string | null {
  for (const name of names) {
    const raw = req.headers[name];
    const value = Array.isArray(raw) ? raw[0] : raw;
    if (typeof value === 'string' && value.trim()) return value.trim();
  }
  return null;
}

function mapCountryHeader(raw: string | null): string | null {
  if (!raw) return null;
  const value = raw.trim();
  if (!value || ['xx', 'unknown', 'n/a', 'local'].includes(value.toLowerCase())) return null;
  const code = value.toUpperCase();
  if (COUNTRY_BY_CODE[code]) return COUNTRY_BY_CODE[code];
  if (/^[A-Z]{2}$/.test(code)) return code;
  return value;
}

function parseHost(referrer: string | null): string {
  if (!referrer) return '';
  try {
    return new URL(referrer).hostname.toLowerCase();
  } catch {
    return referrer.toLowerCase();
  }
}

export function classifyTrafficChannel(input: {
  referrer?: string | null;
  utmSource?: string | null;
  utmMedium?: string | null;
}): TrafficChannel {
  const source = (input.utmSource ?? '').trim().toLowerCase();
  const medium = (input.utmMedium ?? '').trim().toLowerCase();
  const host = parseHost(input.referrer ?? null);
  const combined = `${source} ${medium} ${host}`;

  if (/(mailchimp|newsletter|substack|beehiiv|convertkit)/.test(combined) || medium === 'email') {
    return 'email';
  }
  if (
    /(cpc|ppc|paid|sem|display|paidsearch|paid_search)/.test(medium) ||
    /(googleads|google-ads|google_adwords|adwords|bingads|bing-ads)/.test(combined)
  ) {
    return 'paid_search';
  }
  if (SOCIAL_HOSTS.some((item) => host === item || host.endsWith(`.${item}`)) || medium === 'social') {
    return 'social';
  }
  if (AI_HOSTS.some((item) => host === item || host.endsWith(`.${item}`))) {
    return 'ai_assistant';
  }
  if (SEARCH_HOSTS.some((item) => host.includes(item)) || medium === 'organic') {
    return 'organic_search';
  }
  if (EMAIL_HOSTS.some((item) => host.startsWith(item))) {
    return 'email';
  }
  if (host) {
    return 'referral';
  }
  return 'direct';
}

function detectDevice(req: Request, viewportWidth?: number): DeviceType {
  if (typeof viewportWidth === 'number' && viewportWidth > 0) {
    if (viewportWidth < 768) return 'mobile';
    if (viewportWidth < 1024) return 'tablet';
    return 'desktop';
  }
  const ua = (req.headers['user-agent'] ?? '').toLowerCase();
  if (/ipad|tablet|playbook|silk/.test(ua)) return 'tablet';
  if (/mobi|iphone|ipod|android.*mobile/.test(ua)) return 'mobile';
  return 'desktop';
}

function detectBrowser(req: Request): string | null {
  const ua = (req.headers['user-agent'] ?? '').toLowerCase();
  if (!ua) return null;
  if (ua.includes('edg/')) return 'Edge';
  if (ua.includes('opr/') || ua.includes('opera')) return 'Opera';
  if (ua.includes('chrome/') && !ua.includes('chromium')) return 'Chrome';
  if (ua.includes('firefox/')) return 'Firefox';
  if (ua.includes('safari/')) return 'Safari';
  return 'Other';
}

function detectOs(req: Request): string | null {
  const ua = (req.headers['user-agent'] ?? '').toLowerCase();
  if (!ua) return null;
  if (ua.includes('iphone') || ua.includes('ipad') || ua.includes('ipod')) return 'iOS';
  if (ua.includes('android')) return 'Android';
  if (ua.includes('windows')) return 'Windows';
  if (ua.includes('mac os x') || ua.includes('macintosh')) return 'macOS';
  if (ua.includes('linux')) return 'Linux';
  return 'Other';
}

export function deriveRequestInfo(
  req: Request,
  options: { timezone?: string | null; viewportWidth?: number } = {},
): DerivedRequestInfo {
  const geoHeader = headerValue(req, [
    'cf-ipcountry',
    'x-vercel-ip-country',
    'x-country-code',
    'x-geo-country',
    'x-forwarded-country',
  ]);
  let country = mapCountryHeader(geoHeader);
  if (!country && options.timezone) {
    country = COUNTRY_BY_TIMEZONE[options.timezone.trim()] ?? null;
  }
  const region = headerValue(req, ['x-vercel-ip-country-region', 'x-geo-region', 'x-region']);
  const city = headerValue(req, ['x-vercel-ip-city', 'x-geo-city', 'x-city']);
  return {
    country: country ?? 'Unknown',
    region,
    city,
    deviceType: detectDevice(req, options.viewportWidth),
    browser: detectBrowser(req),
    os: detectOs(req),
  };
}

export function pickOptionalString(value: string | undefined | null): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}
