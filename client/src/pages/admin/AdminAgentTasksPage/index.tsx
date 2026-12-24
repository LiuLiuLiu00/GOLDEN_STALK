import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  CheckCircle2,
  FileCheck2,
  Loader2,
  PauseCircle,
  Plus,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  useAgentDemo,
  type AgentTask,
  type TaskStatus,
} from '@/lib/agent-demo-store';
import AdminPageHeader from '../components/AdminPageHeader';
import NewTaskDialog from './components/NewTaskDialog';
import TaskCard from './components/TaskCard';
import TaskLogDialog from './components/TaskLogDialog';
import { tr } from '@/lib/admin-i18n';

type TaskFilter = TaskStatus | 'all';

const FILTERS: Array<{ value: TaskFilter; label: string }> = [
  { value: 'all', label: tr('全部') },
  { value: 'queued', label: tr('待开始') },
  { value: 'running', label: tr('执行中') },
  { value: 'paused', label: tr('已暂停') },
  { value: 'done', label: tr('已完成') },
  { value: 'failed', label: tr('失败') },
];

const AdminAgentTasksPage: React.FC = () => {
  const { tasks, drafts } = useAgentDemo();
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [newDialogOpen, setNewDialogOpen] = useState(false);
  const [logTask, setLogTask] = useState<AgentTask | null>(null);

  const pendingReviewCount = drafts.filter((draft) => draft.status === 'pending').length;
  const runningCount = tasks.filter((task) => task.status === 'running').length;
  const doneCount = tasks.filter((task) => task.status === 'done').length;

  const filteredTasks = useMemo(
    () => (filter === 'all' ? tasks : tasks.filter((task) => task.status === filter)),
    [filter, tasks],
  );

  const statCards = [
    {
      label: tr('任务总数'),
      value: tasks.length,
      icon: Bot,
      tone: 'text-foreground',
    },
    {
      label: tr('执行中'),
      value: runningCount,
      icon: Loader2,
      tone: 'text-amber-600',
      spin: runningCount > 0,
    },
    {
      label: tr('已完成'),
      value: doneCount,
      icon: CheckCircle2,
      tone: 'text-emerald-600',
    },
    {
      label: tr('待人工审核'),
      value: pendingReviewCount,
      icon: FileCheck2,
      tone: 'text-wheat-deep',
      highlight: pendingReviewCount > 0,
    },
  ];

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={tr("获客任务")}
        description={tr("你负责启动与审核，智能体团队负责采集、分析、创作与发布")}
        actions={
          <>
            <Button size="sm" variant="outline" asChild>
              <Link to="/admin/review">
                <FileCheck2 className="size-3.5" />
                {tr('去审核')}
                {pendingReviewCount > 0 ? (
                  <span className="tnum rounded-full bg-wheat/30 px-1.5 text-[11px] font-medium leading-4 text-wheat-deep">
                    {pendingReviewCount}
                  </span>
                ) : null}
              </Link>
            </Button>
            <Button size="sm" onClick={() => setNewDialogOpen(true)}>
              <Plus className="size-4" />
              {tr('新建获客任务')}
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-wheat-deep/20 bg-wheat/10 px-4 py-3 text-[12px] text-foreground/80">
        <Sparkles className="size-3.5 shrink-0 text-wheat-deep" />
        <span>{tr('人工控制起点：')}</span>
        <span className="font-medium">{tr('启动任务')}</span>
        <span className="text-muted-foreground">→</span>
        <span>{tr('智能体团队自动执行')}</span>
        <span className="text-muted-foreground">→</span>
        <span className="font-medium">{tr('你审核图文')}</span>
        <span className="text-muted-foreground">→</span>
        <span>{tr('通过后发布')}</span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {statCards.map((card) => (
          <div
            key={card.label}
            className={cn(
              'rounded-xl border bg-card px-4 py-4',
              card.highlight ? 'border-wheat-deep/40' : 'border-card-border',
            )}
          >
            <div className="flex items-center justify-between">
              <span className="text-[12px] text-muted-foreground">{card.label}</span>
              <card.icon className={cn('size-4', card.tone, card.spin ? 'animate-spin' : '')} />
            </div>
            <p className="tnum mt-2 text-2xl font-medium leading-none text-foreground">
              {card.value}
            </p>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {FILTERS.map((item) => {
          const count =
            item.value === 'all'
              ? tasks.length
              : tasks.filter((task) => task.status === item.value).length;
          return (
            <button
              key={item.value}
              type="button"
              onClick={() => setFilter(item.value)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-[12px] transition-colors',
                filter === item.value
                  ? 'border-wheat-deep/50 bg-wheat/20 font-medium text-wheat-deep'
                  : 'border-card-border bg-card text-muted-foreground hover:bg-muted/40',
              )}
            >
              {item.label}
              <span className="tnum text-[11px] opacity-70">{count}</span>
            </button>
          );
        })}
      </div>

      {filteredTasks.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-card-border bg-card/60 py-16 text-center">
          <PauseCircle className="size-6 text-muted-foreground" />
          <p className="text-[13px] text-muted-foreground">{tr('这个状态下暂时没有任务')}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredTasks.map((task) => (
            <TaskCard key={task.id} task={task} onShowLogs={setLogTask} />
          ))}
        </div>
      )}

      <NewTaskDialog open={newDialogOpen} onOpenChange={setNewDialogOpen} />
      <TaskLogDialog task={logTask} onOpenChange={(open) => !open && setLogTask(null)} />
    </div>
  );
};

export default AdminAgentTasksPage;
