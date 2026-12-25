import React, { useMemo } from 'react';
import {
  BarChart3,
  CheckCircle2,
  Clock3,
  Database,
  FileCheck2,
  Loader2,
  PauseCircle,
  PenLine,
  ShieldCheck,
  XCircle,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { AgentTask } from '@/lib/agent-demo-store';
import {
  buildTaskPipeline,
  type PipelineOverall,
  type PipelineStage,
  type PipelineStageKey,
  type PipelineStageStatus,
} from '@/lib/task-pipeline';

const STAGE_ICONS: Record<PipelineStageKey, LucideIcon> = {
  collect: Database,
  analyze: BarChart3,
  create: PenLine,
  publish: ShieldCheck,
};

const STAGE_STATUS_META: Record<
  PipelineStageStatus,
  { label: string; className: string; icon: LucideIcon; spin?: boolean }
> = {
  done: {
    label: '已完成',
    className: 'border-emerald-200 bg-emerald-50 text-emerald-700',
    icon: CheckCircle2,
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
    icon: Clock3,
  },
  failed: {
    label: '失败',
    className: 'border-rose-200 bg-rose-50 text-rose-700',
    icon: XCircle,
  },
};

interface StageCardProps {
  stage: PipelineStage;
}

const StageCard: React.FC<StageCardProps> = ({ stage }) => {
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
        <div className="flex min-w-0 items-center gap-2">
          <span
            className="flex size-7 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: stage.accent + '1a', color: stage.accent }}
          >
            <Icon className="size-3.5" />
          </span>
          <span className="truncate text-[13px] font-medium text-foreground">{stage.label}</span>
        </div>
        <span className="tnum shrink-0 text-[13px] font-semibold leading-5" style={{ color: stage.accent }}>
          {stage.percent}%
        </span>
      </div>

      <div className="mt-3 flex items-center justify-between gap-2">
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
          {stage.doneCount} / {stage.totalCount}
        </span>
      </div>

      <div className="mt-3 flex items-center gap-1" aria-hidden="true">
        {Array.from({ length: stage.totalCount }).map((_, index) => {
          const isDone = index < stage.doneCount;
          const isActive = stage.status === 'running' && index === stage.doneCount;
          const isFailed = stage.status === 'failed' && index === 0;
          return (
            <span
              key={index}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                !isDone && !isActive && !isFailed ? 'bg-muted' : '',
                isFailed ? 'bg-rose-400' : '',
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
        {stage.steps.map((step) => (
          <li key={step.label} className="flex items-center gap-1.5 text-[11px] leading-5">
            <span
              className={cn(
                'size-1.5 shrink-0 rounded-full',
                step.done ? '' : step.failed ? 'bg-rose-500' : step.active ? 'animate-pulse bg-wheat-deep' : 'bg-muted-foreground/30',
              )}
              style={step.done ? { backgroundColor: stage.accent } : undefined}
            />
            <span className={cn('tnum w-[52px] shrink-0 text-muted-foreground', !(step.done || step.active || step.failed) && 'opacity-50')}>
              {step.time}
            </span>
            <span
              className={cn(
                'min-w-0 truncate',
                step.done
                  ? 'text-foreground/85'
                  : step.active
                    ? 'font-medium text-foreground'
                    : step.failed
                      ? 'text-rose-600'
                      : 'text-muted-foreground/55',
              )}
            >
              {step.label}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
};

const OVERALL_META: Record<
  PipelineOverall['status'],
  { color: string; icon: LucideIcon; spin?: boolean }
> = {
  done: { color: '#5f8f6a', icon: CheckCircle2 },
  review: { color: '#c08a3e', icon: FileCheck2 },
  running: { color: '#c08a3e', icon: Loader2, spin: true },
  paused: { color: '#6c8fa8', icon: PauseCircle },
  pending: { color: '#9a9082', icon: Clock3 },
  failed: { color: '#c25b5b', icon: XCircle },
};

const OVERALL_PILL_CLASS: Record<PipelineOverall['status'], string> = {
  done: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  review: 'border-amber-200 bg-amber-50 text-amber-700',
  running: 'border-amber-200 bg-amber-50 text-amber-700',
  paused: 'border-sky-200 bg-sky-50 text-sky-700',
  pending: 'border-card-border bg-muted/50 text-muted-foreground',
  failed: 'border-rose-200 bg-rose-50 text-rose-700',
};

interface OverallCardProps {
  overall: PipelineOverall;
  className?: string;
}

const OverallCard: React.FC<OverallCardProps> = ({ overall, className }) => {
  const meta = OVERALL_META[overall.status];
  const StatusIcon = meta.icon;
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - overall.percent / 100);

  return (
    <div
      className={cn(
        'flex h-full min-w-0 flex-col rounded-xl border border-card-border bg-card p-4',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[13px] font-medium text-foreground">总体进度</span>
        <span
          className={cn(
            'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] leading-4',
            OVERALL_PILL_CLASS[overall.status],
          )}
        >
          {overall.statusLabel}
        </span>
      </div>

      <div className="flex flex-1 items-center justify-center py-3">
        <div className="relative size-[124px]">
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
              stroke={meta.color}
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={dashOffset}
              className="transition-[stroke-dashoffset] duration-500 ease-out"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="tnum text-[26px] font-semibold leading-none text-foreground">
              {overall.percent}%
            </span>
            <span className="mt-1 text-[10px] text-muted-foreground">总体进度</span>
          </div>
        </div>
      </div>

      <div className="flex items-start gap-2 rounded-lg border border-card-border bg-muted/30 px-2.5 py-2">
        <span
          className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full"
          style={{ backgroundColor: meta.color + '1a', color: meta.color }}
        >
          <StatusIcon className={cn('size-3.5', meta.spin ? 'animate-spin' : '')} />
        </span>
        <div className="min-w-0">
          <p className="text-[12px] font-medium leading-5 text-foreground">{overall.statusText}</p>
          <p className="text-[10px] leading-4 text-muted-foreground">{overall.statusHint}</p>
        </div>
      </div>

      <p className="tnum mt-2 text-center text-[10px] text-muted-foreground">
        {overall.doneCount} / {overall.totalCount} 步完成
      </p>
    </div>
  );
};

interface TaskPipelineBoardProps {
  task: AgentTask;
}

const TaskPipelineBoard: React.FC<TaskPipelineBoardProps> = ({ task }) => {
  const pipeline = useMemo(() => buildTaskPipeline(task), [task]);

  return (
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
      {pipeline.stages.map((stage) => (
        <StageCard key={stage.key} stage={stage} />
      ))}
      <OverallCard overall={pipeline.overall} className="md:col-span-2 xl:col-span-1" />
    </div>
  );
};

export default TaskPipelineBoard;
