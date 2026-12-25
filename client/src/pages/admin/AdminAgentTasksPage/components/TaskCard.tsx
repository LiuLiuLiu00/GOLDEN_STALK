import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Circle,
  CircleAlert,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  ScrollText,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';
import {
  getTaskStatusMeta,
  pauseTask,
  startTask,
  type AgentTask,
  type TaskStage,
} from '@/lib/agent-demo-store';

interface TaskCardProps {
  task: AgentTask;
  onShowLogs: (task: AgentTask) => void;
  selected?: boolean;
  onSelect?: (task: AgentTask) => void;
}

const STAGE_ICON: Record<TaskStage['status'], React.ReactNode> = {
  done: <Check className="size-3" />,
  running: <Loader2 className="size-3 animate-spin" />,
  pending: <Circle className="size-3" />,
  failed: <CircleAlert className="size-3" />,
};

const STAGE_STYLE: Record<TaskStage['status'], string> = {
  done: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  running: 'border-amber-200 bg-amber-50 text-amber-700',
  pending: 'border-card-border bg-muted/40 text-muted-foreground',
  failed: 'border-rose-200 bg-rose-50 text-rose-700',
};

const TaskCard: React.FC<TaskCardProps> = ({ task, onShowLogs, selected, onSelect }) => {
  const statusMeta = getTaskStatusMeta(task.status);

  return (
    <div
      onClick={(event) => {
        const target = event.target as HTMLElement | null;
        if (target && target.closest('a,button')) return;
        onSelect?.(task);
      }}
      className={cn(
        'rounded-xl border bg-card p-5 transition-shadow hover:shadow-sm',
        onSelect ? 'cursor-pointer' : '',
        selected ? 'border-wheat-deep/50 ring-1 ring-wheat-deep/25' : 'border-card-border',
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5',
                statusMeta.className,
              )}
            >
              <span className={cn('size-1.5 rounded-full', statusMeta.dotClassName)} />
              {statusMeta.label}
            </span>
            <span className="rounded-sm border border-card-border bg-muted/40 px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground">
              {task.platform}
            </span>
            {task.platform === '小红书' ? (
              <span className="rounded-sm border border-card-border bg-muted/40 px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground">
                风格：{task.style ?? '默认'}
              </span>
            ) : null}
            <span className="tnum text-[11px] text-muted-foreground">{task.createdAt}</span>
          </div>

          <h3 className="mt-2.5 text-[15px] font-medium leading-snug text-foreground">
            {task.name}
          </h3>
          <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
            目标人群：{task.audience}
          </p>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
            需求：{task.brief}
          </p>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {task.status === 'queued' ? (
            <Button size="sm" onClick={() => startTask(task.id)}>
              <Play className="size-3.5" />
              启动任务
            </Button>
          ) : null}

          {task.status === 'running' ? (
            <Button size="sm" variant="outline" onClick={() => pauseTask(task.id)}>
              <Pause className="size-3.5" />
              暂停
            </Button>
          ) : null}

          {task.status === 'paused' ? (
            <Button size="sm" onClick={() => startTask(task.id)}>
              <Play className="size-3.5" />
              继续执行
            </Button>
          ) : null}

          {task.status === 'failed' ? (
            <Button size="sm" variant="outline" onClick={() => startTask(task.id)}>
              <RotateCcw className="size-3.5" />
              重试
            </Button>
          ) : null}

          {task.status === 'done' && task.draftId ? (
            <Button asChild size="sm" variant="outline">
              <Link to={`/admin/review?draft=${task.draftId}`}>
                去审核
                <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          ) : null}

          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground"
            onClick={() => onShowLogs(task)}
          >
            <ScrollText className="size-3.5" />
            日志
          </Button>
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1.5 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>执行进度</span>
          <span className="tnum">{task.progress}%</span>
        </div>
        <Progress value={task.progress} className="h-1.5" />
      </div>

      <div className="mt-3.5 flex flex-wrap items-center gap-1.5">
        {task.stages.map((stage, index) => (
          <React.Fragment key={stage.key}>
            <span
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] leading-none',
                STAGE_STYLE[stage.status],
              )}
            >
              {STAGE_ICON[stage.status]}
              {stage.label}
            </span>
            {index < task.stages.length - 1 ? (
              <ChevronRight className="size-3 text-muted-foreground/60" />
            ) : null}
          </React.Fragment>
        ))}
        {task.status === 'failed' ? (
          <span className="ml-1 text-[11px] text-rose-600">
            失败原因见日志，可点击「重试」重新执行
          </span>
        ) : null}
      </div>
    </div>
  );
};

export default TaskCard;
