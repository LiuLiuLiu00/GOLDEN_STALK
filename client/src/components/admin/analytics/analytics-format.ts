import dayjs from 'dayjs';
import { tr } from '@/lib/admin-i18n';
import {
  DEVICE_TYPE_LABELS_ZH,
  type AnalyticsRangeDays,
} from '@shared/api.interface';

export function formatCount(value: number): string {
  return value.toLocaleString('zh-CN');
}

export function sharePercent(share: number): number {
  if (!Number.isFinite(share) || share <= 0) return 0;
  return Math.min(share * 100, 100);
}

export function formatShare(share: number): string {
  return `${sharePercent(share).toFixed(1)}%`;
}

export function formatClock(iso: string): string {
  return dayjs(iso).format('HH:mm');
}

export function formatRefreshTime(iso: string): string {
  return dayjs(iso).format('HH:mm:ss');
}

export function formatRangeLabel(days: AnalyticsRangeDays): string {
  if (days === 180) return tr('近半年');
  return `${tr('过去')} ${days} ${tr('天')}`;
}

export function formatConversionRate(numerator: number, denominator: number): string {
  if (denominator <= 0) return '—';
  return `${((numerator / denominator) * 100).toFixed(1)}%`;
}

export function deviceTypeLabel(value: string): string {
  if (value === 'desktop') return DEVICE_TYPE_LABELS_ZH.desktop;
  if (value === 'mobile') return DEVICE_TYPE_LABELS_ZH.mobile;
  if (value === 'tablet') return DEVICE_TYPE_LABELS_ZH.tablet;
  return value;
}
