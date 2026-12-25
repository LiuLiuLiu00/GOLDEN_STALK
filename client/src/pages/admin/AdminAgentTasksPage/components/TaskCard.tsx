import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Pause, Play, RotateCcw, ScrollText } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  getTaskStatusMeta,
  pauseTask,
  startTask,
  type AgentTask,
} from '@/lib/agent-demo-store';

interface TaskCardProps {
  task: AgentTask;
  onShowLogs: (task: AgentTask) => void;
  selected?: boolean;
  onSelect?: (task: AgentTask) => void;
}

const chipClass =
  'rounded-sm border border-card-border bg-muted/40 px-1.5 py-0.5 text-[11px] leading-4 text-muted-foreground';

const actionButtonClass = 'h-7 gap-1.5 px-2.5 text-[12px]';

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
        'rounded-xl border bg-card px-4 py-3.5 transition-shadow hover:shadow-sm',
        onSelect ? 'cursor-pointer' : '',
        selected ? 'border-wheat-deep/50 ring-1 ring-wheat-deep/25' : 'border-card-border',
      )}
    >
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span
          className={cn(
            'inline-flex shrink-0 items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5',
            statusMeta.className,
          )}
        >
          <span className={cn('size-1.5 rounded-full', statusMeta.dotClassName)} />
          {statusMeta.label}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="min-w-0 text-[14px] font-medium leading-5 text-foreground">
              {task.name}
            </h3>
            <span className={chipClass}>{task.platform}</span>
            {task.platform === '小红书' ? (
              <span className={chipClass}>风格：{task.style ?? '默认'}</span>
            ) : null}
            <span className="tnum text-[11px] text-muted-foreground">{task.createdAt}</span>
          </div>
          <p className="mt-1 truncate text-[11px] leading-4 text-muted-foreground">
            目标人群：{task.audience} · 需求：{task.brief}
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {task.status === 'queued' ? (
            <Button size="sm" className={actionButtonClass} onClick={() => startTask(task.id)}>
              <Play className="size-3" />
              启动任务
            </Button>
          ) : null}

          {task.status === 'running' ? (
            <Button
              size="sm"
              variant="outline"
              className={actionButtonClass}
              onClick={() => pauseTask(task.id)}
            >
              <Pause className="size-3" />
              暂停
            </Button>
          ) : null}

          {task.status === 'paused' ? (
            <Button size="sm" className={actionButtonClass} onClick={() => startTask(task.id)}>
              <Play className="size-3" />
              继续执行
            </Button>
          ) : null}

          {task.status === 'failed' ? (
            <Button
              size="sm"
              variant="outline"
              className={actionButtonClass}
              onClick={() => startTask(task.id)}
            >
              <RotateCcw className="size-3" />
              重试
            </Button>
          ) : null}

          {task.status === 'done' && task.draftId ? (
            <Button asChild size="sm" variant="outline" className={actionButtonClass}>
              <Link to={`/admin/review?draft=${task.draftId}`}>
                去审核
                <ArrowRight className="size-3" />
              </Link>
            </Button>
          ) : null}

          <Button
            size="sm"
            variant="ghost"
            className={cn(actionButtonClass, 'text-muted-foreground')}
            onClick={() => onShowLogs(task)}
          >
            <ScrollText className="size-3" />
            日志
          </Button>
        </div>
      </div>

      <div className="mt-2.5 flex items-center gap-2">
        <div className="h-1 flex-1 overflow-hidden rounded-full bg-muted">
          <div
            className="h-full rounded-full bg-wheat-deep transition-[width] duration-500"
            style={{ width: `${task.progress}%` }}
          />
        </div>
        <span className="tnum w-9 shrink-0 text-right text-[11px] text-muted-foreground">
          {task.progress}%
        </span>
      </div>
    </div>
  );
};

export default TaskCard;
