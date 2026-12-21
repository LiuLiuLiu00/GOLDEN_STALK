import React from 'react';
import type { AnalyticsFunnelStage } from '@shared/api.interface';
import AnalyticsCard from './AnalyticsCard';
import AnalyticsEmptyState from './AnalyticsEmptyState';
import { formatCount } from './analytics-format';

interface AnalyticsFunnelCardProps {
  funnel: AnalyticsFunnelStage[];
}

const AnalyticsFunnelCard: React.FC<AnalyticsFunnelCardProps> = ({ funnel }) => {
  const maxCount: number = funnel.reduce(
    (max: number, stage: AnalyticsFunnelStage) => Math.max(max, stage.count),
    0,
  );

  return (
    <AnalyticsCard title="转化漏斗" hint="商品页 → 支付的关键行为">
      {funnel.length === 0 ? (
        <AnalyticsEmptyState
          title="暂无转化数据"
          description="所选时间范围内还没有漏斗相关行为。"
        />
      ) : (
        <>
          <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
            <span>阶段</span>
            <div className="flex items-center gap-2">
              <span>数量</span>
              <span className="w-14 text-right">较上一步</span>
            </div>
          </div>
          <ol className="space-y-3.5">
            {funnel.map((stage: AnalyticsFunnelStage) => {
              const widthPct: number = maxCount > 0 ? (stage.count / maxCount) * 100 : 0;
              return (
                <li key={stage.key} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[13px] text-foreground">{stage.label}</span>
                    <div className="flex items-center gap-2">
                      <span className="tnum text-[13px] font-medium text-foreground">
                        {formatCount(stage.count)}
                      </span>
                      <span className="tnum w-14 shrink-0 text-right text-[11px] text-muted-foreground">
                        {stage.rateFromPrevious === null
                          ? '—'
                          : `${stage.rateFromPrevious.toFixed(1)}%`}
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </AnalyticsCard>
  );
};

export default AnalyticsFunnelCard;
