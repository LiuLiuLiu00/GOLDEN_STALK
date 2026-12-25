import React, { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Database,
  Loader2,
  PenLine,
  RotateCcw,
  Send,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  appendOutboundLogs,
  buildOutboundPlan,
  emptyOutboundLogs,
  OUTBOUND_LEADS,
  OUTBOUND_STAGES,
  type OutboundLeadCategory,
  type OutboundLeadStatus,
  type OutboundRunPlan,
  type OutboundStageKey,
  type OutboundStageLogs,
} from '@/lib/outbound-demo';
import AdminPageHeader from '../components/AdminPageHeader';
import DemoTag from '../components/DemoTag';

const TICK_MS = 650;
const STEP = 5;

const STAGE_ICONS: Record<OutboundStageKey, LucideIcon> = {
  discover: Database,
  profile: BarChart3,
  create: PenLine,
  reach: Send,
  review: ShieldCheck,
};

type StageStatus = 'done' | 'running' | 'pending';

const STAGE_STATUS_META: Record<
  StageStatus,
  { label: string; className: string; icon: LucideIcon; spin?: boolean }
> = {
  done: {
    label: '已完成',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: ShieldCheck,
  },
  running: {
    label: '进行中',
    className: 'border-amber-200 bg-amber-50 text-amber-700',
    icon: Loader2,
    spin: true,
  },
  pending: {
    label: '等待中',
    className: 'border-card-border bg-muted/50 text-muted-foreground',
    icon: BarChart3,
  },
};

interface StageView {
  key: OutboundStageKey;
  label: string;
  hint: string;
  accent: string;
  status: StageStatus;
  doneCount: number;
  percent: number;
  logs: Array<{ time: string; text: string }>;
}

const OUTBOUND_ACCENT = '#c08a3e';

const OutboundStageCard: React.FC<{ stage: StageView }> = ({ stage }) => {
  const Icon = STAGE_ICONS[stage.key];
  const statusMeta = STAGE_STATUS_META[stage.status];
  const StatusIcon = statusMeta.icon;

  return (
    <div
      className={cn(
        'flex h-full min-w-0 flex-col rounded-xl border border-card-border bg-card p-4',
        stage.status === 'running' ? 'pipeline-node-running' : '',
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex min-w-0 items-start gap-2">
          <span
            className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: stage.accent + '1a', color: stage.accent }}
          >
            <Icon className="size-3.5" />
          </span>
          <span className="min-w-0 text-[13px] font-medium leading-snug text-foreground">
            {stage.label}
          </span>
        </div>
        <span
          className="tnum shrink-0 text-[13px] font-semibold leading-5"
          style={{ color: stage.accent }}
        >
          {stage.percent}%
        </span>
      </div>

      <p className="mt-2 line-clamp-2 min-h-[32px] text-[11px] leading-4 text-muted-foreground">
        {stage.hint}
      </p>

      <div className="mt-2.5 flex items-center justify-between gap-2">
        <span
          className={cn(
            'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-4',
            statusMeta.className,
          )}
        >
          <StatusIcon className={cn('size-3', statusMeta.spin ? 'animate-spin' : '')} />
          {statusMeta.label}
        </span>
        <span className="tnum text-[11px] text-muted-foreground">
          {stage.doneCount} / 4
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, index) => {
          const isDone = index < stage.doneCount;
          const isActive = stage.status === 'running' && index === stage.doneCount;
          return (
            <span
              key={index}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                !isDone && !isActive ? 'bg-muted' : '',
              )}
              style={
                isDone
                  ? { backgroundColor: stage.accent }
                  : isActive
                    ? { backgroundColor: stage.accent + '80' }
                    : undefined
              }
            />
          );
        })}
      </div>

      <ul className="mt-3.5 space-y-1.5">
        {stage.logs.map((log, index) => (
          <li key={log.time + '-' + index} className="flex items-start gap-1.5 text-[11px] leading-5">
            <span
              className="mt-[5px] size-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: stage.accent }}
            />
            <span className="tnum w-[52px] shrink-0 text-muted-foreground">{log.time}</span>
            <span className="min-w-0 flex-1 text-foreground/85">{log.text}</span>
          </li>
        ))}
        {stage.status === 'running' ? (
          <li className="flex items-center gap-1.5 text-[11px] leading-5">
            <span className="size-1.5 shrink-0 animate-pulse rounded-full bg-wheat-deep" />
            <span className="tnum w-[52px] shrink-0 text-muted-foreground">--:--</span>
            <span className="font-medium text-foreground">正在执行中…</span>
          </li>
        ) : null}
        {stage.status === 'pending' && stage.logs.length === 0 ? (
          <li className="flex items-center gap-1.5 text-[11px] leading-5">
            <span className="size-1.5 shrink-0 rounded-full bg-muted-foreground/30" />
            <span className="tnum w-[52px] shrink-0 text-muted-foreground">--:--</span>
            <span className="text-muted-foreground/60">等待该环节执行</span>
          </li>
        ) : null}
      </ul>
    </div>
  );
};

const LEAD_STATUS_CLASS: Record<OutboundLeadStatus, string> = {
  待触达: 'border-card-border bg-muted/50 text-muted-foreground',
  已触达: 'border-sky-200 bg-sky-50 text-sky-700',
  已回复: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  跟进中: 'border-amber-200 bg-amber-50 text-amber-700',
  人工复核: 'border-rose-200 bg-rose-50 text-rose-700',
};

const LEAD_CATEGORIES: Array<OutboundLeadCategory | '全部'> = [
  '全部',
  '画廊',
  '软装公司',
  '礼品商',
  '家居博主',
];

interface SimState {
  progress: number;
  logs: OutboundStageLogs;
  status: 'running' | 'done';
}

const AdminOutboundLeadsPage: React.FC = () => {
  const [plan, setPlan] = useState<OutboundRunPlan>(() => buildOutboundPlan());
  const [sim, setSim] = useState<SimState>(() => ({
    progress: 0,
    logs: emptyOutboundLogs(),
    status: 'running',
  }));
  const [category, setCategory] = useState<OutboundLeadCategory | '全部'>('全部');

  useEffect(() => {
    if (sim.status !== 'running') return;
    const timer = window.setInterval(() => {
      setSim((current) => {
        if (current.status !== 'running') return current;
        const next = Math.min(100, current.progress + STEP);
        return {
          progress: next,
          logs: appendOutboundLogs(plan, current.logs, current.progress, next),
          status: next >= 100 ? 'done' : 'running',
        };
      });
    }, TICK_MS);
    return () => window.clearInterval(timer);
  }, [sim.status, plan]);

  const handleRestart = (): void => {
    setPlan(buildOutboundPlan());
    setSim({ progress: 0, logs: emptyOutboundLogs(), status: 'running' });
  };

  const stageViews: StageView[] = useMemo(() => {
    const firstIncomplete = OUTBOUND_STAGES.findIndex(
      (stage) => sim.logs[stage.key].length < 4,
    );
    return OUTBOUND_STAGES.map((meta, index) => {
      const logs = sim.logs[meta.key];
      const doneCount = Math.min(4, logs.length);
      const status: StageStatus =
        doneCount >= 4
          ? 'done'
          : sim.status === 'running' && index === firstIncomplete
            ? 'running'
            : 'pending';
      return {
        key: meta.key,
        label: meta.label,
        hint: meta.hint,
        accent: meta.accent,
        status,
        doneCount,
        percent: doneCount * 25,
        logs,
      };
    });
  }, [sim]);

  const totalSteps = OUTBOUND_STAGES.length * 4;
  const doneSteps = stageViews.reduce((sum, stage) => sum + stage.doneCount, 0);
  const overallPercent = Math.round((doneSteps / totalSteps) * 100);
  const overallDone = sim.status === 'done';
  const overallColor = overallDone ? '#5f8f6a' : OUTBOUND_ACCENT;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - overallPercent / 100);

  const { metrics } = plan;
  const validShown =
    sim.progress >= 20
      ? metrics.valid
      : Math.round((metrics.valid * sim.progress) / 20);
  const sentShown =
    sim.progress >= 80
      ? metrics.sent
      : sim.progress >= 60
        ? Math.round((metrics.sent * (sim.progress - 60)) / 20)
        : 0;
  const repliesShown =
    sim.progress >= 80
      ? metrics.replies
      : sim.progress >= 60
        ? Math.round((metrics.replies * (sim.progress - 60)) / 20)
        : 0;
  const highIntentShown =
    sim.progress >= 100
      ? metrics.highIntent
      : sim.progress >= 80
        ? Math.round((metrics.highIntent * (sim.progress - 80)) / 20)
        : 0;

  const kpis = [
    { label: '有效线索', value: validShown },
    { label: '已触达', value: sentShown },
    { label: '已回复', value: repliesShown },
    { label: '高意向', value: highIntentShown },
  ];

  const filteredLeads = useMemo(
    () => (category === '全部' ? OUTBOUND_LEADS : OUTBOUND_LEADS.filter((lead) => lead.category === category)),
    [category],
  );

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="主动获客"
        description="按产品画像主动挖掘线索、研判客户画像、个性化触达并分级流转"
        actions={
          <Button size="sm" variant="outline" onClick={handleRestart}>
            <RotateCcw className="size-3.5" />
            重新演示
          </Button>
        }
      />

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-medium text-foreground">智能体流程</h2>
            <span className="text-[11px] text-muted-foreground">
              线索挖掘 → 画像研判 → 内容生成 → 定向触达 → 分级终审
            </span>
          </div>
          <DemoTag />
        </div>

        <div className="flex flex-wrap items-center gap-x-6 gap-y-4 rounded-xl border border-card-border bg-card px-5 py-4">
          <div className="relative size-[92px] shrink-0">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90">
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke="currentColor"
                strokeWidth="9"
                className="text-muted"
              />
              <circle
                cx="60"
                cy="60"
                r={radius}
                fill="none"
                stroke={overallColor}
                strokeWidth="9"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={dashOffset}
                className="transition-[stroke-dashoffset] duration-500 ease-out"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="tnum text-[22px] font-semibold leading-none text-foreground">
                {overallPercent}%
              </span>
              <span className="mt-1 text-[10px] text-muted-foreground">总体进度</span>
            </div>
          </div>

          <div className="min-w-[180px] flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[14px] font-medium text-foreground">总体进度</span>
              <span
                className={cn(
                  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] leading-4',
                  overallDone
                    ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                    : 'border-amber-200 bg-amber-50 text-amber-700',
                )}
              >
                {overallDone ? null : <Loader2 className="size-3 animate-spin" />}
                {overallDone ? '已完成' : '进行中'}
              </span>
              <span className="tnum text-[11px] text-muted-foreground">
                {doneSteps} / {totalSteps} 步完成
              </span>
            </div>
            <p className="mt-1 text-[12px] text-foreground/85">
              {overallDone ? '主动获客流程已完成' : '正在挖掘线索并生成个性化触达内容'}
            </p>
            <p className="mt-0.5 text-[11px] text-muted-foreground">
              {overallDone ? '高价值线索已推送人工复核，可继续跟进' : '智能体按计划自动推进，请耐心等待…'}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-2.5 sm:grid-cols-4">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="min-w-[64px]">
                <p className="tnum text-[18px] font-semibold leading-6 text-foreground">
                  {kpi.value}
                </p>
                <p className="text-[11px] text-muted-foreground">{kpi.label}</p>
              </div>
            ))}
          </div>
        </div>

        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
          {stageViews.map((stage) => (
            <OutboundStageCard key={stage.key} stage={stage} />
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-medium text-foreground">线索池</h2>
            <span className="tnum text-[11px] text-muted-foreground">
              共 {OUTBOUND_LEADS.length} 条
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {LEAD_CATEGORIES.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => setCategory(item)}
                className={cn(
                  'rounded-md border px-2.5 py-1 text-[12px] transition-colors',
                  category === item
                    ? 'border-wheat-deep/50 bg-wheat/20 font-medium text-wheat-deep'
                    : 'border-card-border bg-card text-muted-foreground hover:bg-muted/40',
                )}
              >
                {item}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-xl border border-card-border bg-card">
          <div className="overflow-x-auto">
            <div className="min-w-[860px]">
              <div className="grid grid-cols-[minmax(200px,1.4fr)_96px_140px_96px_minmax(220px,1.6fr)_56px] items-center gap-3 border-b border-border px-4 py-2.5 text-[11px] text-muted-foreground">
                <span>客户</span>
                <span>类型</span>
                <span>适配度</span>
                <span>状态</span>
                <span>最近动作</span>
                <span className="text-right">时间</span>
              </div>
              {filteredLeads.map((lead) => (
                <div
                  key={lead.id}
                  className="grid grid-cols-[minmax(200px,1.4fr)_96px_140px_96px_minmax(220px,1.6fr)_56px] items-center gap-3 border-b border-border/70 px-4 py-2.5 text-[12px] last:border-0"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium text-foreground">{lead.name}</p>
                    <p className="mt-0.5 text-[11px] leading-4 text-muted-foreground">
                      {lead.platform} · {lead.region}
                    </p>
                  </div>
                  <span className="w-fit rounded-sm border border-card-border bg-muted/40 px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground">
                    {lead.category}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="tnum w-5 text-right text-[12px] text-foreground">{lead.fit}</span>
                    <span className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
                      <span
                        className="block h-full rounded-full"
                        style={{
                          width: lead.fit + '%',
                          backgroundColor: lead.fit >= 80 ? '#6f7a52' : '#c08a3e',
                        }}
                      />
                    </span>
                  </div>
                  <span
                    className={cn(
                      'w-fit rounded-full border px-2 py-0.5 text-[11px] leading-4',
                      LEAD_STATUS_CLASS[lead.status],
                    )}
                  >
                    {lead.status}
                  </span>
                  <p className="truncate text-[11px] leading-4 text-muted-foreground">{lead.note}</p>
                  <span className="tnum text-right text-[11px] text-muted-foreground">{lead.time}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AdminOutboundLeadsPage;
