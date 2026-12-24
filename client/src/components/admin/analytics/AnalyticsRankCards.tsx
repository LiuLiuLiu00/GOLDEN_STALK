import React, { useMemo } from 'react';
import { Globe, Inbox, Monitor, Users } from 'lucide-react';
import type {
  AnalyticsChannelRow,
  AnalyticsCountryRow,
  AnalyticsDeviceRow,
  AnalyticsSurveyRow,
} from '@shared/api.interface';
import AnalyticsRankCard, { type AnalyticsRankRow } from './AnalyticsRankCard';
import { formatCount } from './analytics-format';
import { tr } from '@/lib/admin-i18n';

interface AnalyticsChannelsCardProps {
  channels: AnalyticsChannelRow[];
}

export const AnalyticsChannelsCard: React.FC<AnalyticsChannelsCardProps> = ({ channels }) => {
  const rows = useMemo<AnalyticsRankRow[]>(
    () =>
      [...channels]
        .sort((a: AnalyticsChannelRow, b: AnalyticsChannelRow) => b.visitors - a.visitors)
        .map((row: AnalyticsChannelRow) => ({
          key: row.channel,
          label: row.label,
          value: `${formatCount(row.visitors)} ${tr('访客')}`,
          detail: `${tr('会话')} ${formatCount(row.sessions)} · ${tr('浏览')} ${formatCount(row.pageViews)}`,
          share: row.share,
        })),
    [channels],
  );

  return (
    <AnalyticsRankCard
      title={tr("来源渠道")}
      rows={rows}
      emptyTitle={tr("暂无来源渠道")}
      emptyDescription={tr("所选时间范围内还没有渠道访问记录。")}
      emptyIcon={Inbox}
    />
  );
};

interface AnalyticsCountriesCardProps {
  countries: AnalyticsCountryRow[];
}

export const AnalyticsCountriesCard: React.FC<AnalyticsCountriesCardProps> = ({ countries }) => {
  const rows = useMemo<AnalyticsRankRow[]>(
    () =>
      [...countries]
        .sort((a: AnalyticsCountryRow, b: AnalyticsCountryRow) => b.visitors - a.visitors)
        .slice(0, 12)
        .map((row: AnalyticsCountryRow, index: number) => ({
          key: `${row.country}-${index}`,
          label: row.country || tr('未知地区'),
          value: `${formatCount(row.visitors)} ${tr('访客')}`,
          detail: `${tr('会话')} ${formatCount(row.sessions)}`,
          share: row.share,
        })),
    [countries],
  );

  return (
    <AnalyticsRankCard
      title={tr("国家 / 地区")}
      rows={rows}
      emptyTitle={tr("暂无国家/地区")}
      emptyDescription={tr("所选时间范围内还没有地区访问记录。")}
      emptyIcon={Globe}
    />
  );
};

interface AnalyticsDevicesCardProps {
  devices: AnalyticsDeviceRow[];
}

export const AnalyticsDevicesCard: React.FC<AnalyticsDevicesCardProps> = ({ devices }) => {
  const rows = useMemo<AnalyticsRankRow[]>(
    () =>
      [...devices]
        .sort((a: AnalyticsDeviceRow, b: AnalyticsDeviceRow) => b.visitors - a.visitors)
        .map((row: AnalyticsDeviceRow) => ({
          key: row.deviceType,
          label: row.label,
          value: `${formatCount(row.visitors)} ${tr('访客')}`,
          detail: `${tr('浏览')} ${formatCount(row.pageViews)}`,
          share: row.share,
        })),
    [devices],
  );

  return (
    <AnalyticsRankCard
      title={tr("设备类型")}
      rows={rows}
      emptyTitle={tr("暂无设备数据")}
      emptyDescription={tr("所选时间范围内还没有设备访问记录。")}
      emptyIcon={Monitor}
    />
  );
};

interface AnalyticsSurveyCardProps {
  survey: AnalyticsSurveyRow[];
  surveyTotal: number;
}

export const AnalyticsSurveyCard: React.FC<AnalyticsSurveyCardProps> = ({
  survey,
  surveyTotal,
}) => {
  const rows = useMemo<AnalyticsRankRow[]>(
    () =>
      [...survey]
        .sort((a: AnalyticsSurveyRow, b: AnalyticsSurveyRow) => b.count - a.count)
        .map((row: AnalyticsSurveyRow) => ({
          key: row.sourceKey,
          label: row.label,
          value: `${formatCount(row.count)} ${tr('份')}`,
          share: row.share,
        })),
    [survey],
  );

  return (
    <AnalyticsRankCard
      title={tr("客户自述来源")}
      hint={`${tr('首次来源问卷')} · ${tr('共')} ${formatCount(surveyTotal)} ${tr('份')}`}
      rows={rows}
      listClassName="grid grid-cols-1 gap-x-4 gap-y-2.5 sm:grid-cols-2"
      emptyTitle={tr("暂无问卷数据")}
      emptyDescription={tr("访客提交首次来源问卷后会显示在这里。")}
      emptyIcon={Users}
    />
  );
};
