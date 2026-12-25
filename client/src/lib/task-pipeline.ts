import type { AgentTask, TaskStage } from '@/lib/agent-demo-store';

export type PipelineStageKey = TaskStage['key'];
export type PipelineStageStatus = 'done' | 'running' | 'pending' | 'failed';
export type PipelineOverallStatus = 'done' | 'review' | 'running' | 'paused' | 'pending' | 'failed';

export interface PipelineStep {
  label: string;
  time: string;
  done: boolean;
  active: boolean;
  failed: boolean;
}

export interface PipelineStage {
  key: PipelineStageKey;
  label: string;
  accent: string;
  percent: number;
  doneCount: number;
  totalCount: number;
  status: PipelineStageStatus;
  steps: PipelineStep[];
}

export interface PipelineOverall {
  percent: number;
  doneCount: number;
  totalCount: number;
  status: PipelineOverallStatus;
  statusLabel: string;
  statusText: string;
  statusHint: string;
}

export interface TaskPipeline {
  stages: PipelineStage[];
  overall: PipelineOverall;
}

const STAGE_META: Array<{ key: PipelineStageKey; label: string; accent: string }> = [
  { key: 'collect', label: '数据采集', accent: '#8c422c' },
  { key: 'analyze', label: '选题分析', accent: '#a85a26' },
  { key: 'create', label: '图文创作', accent: '#c08a3e' },
  { key: 'publish', label: '审核发布', accent: '#6f7a52' },
];

const STEP_TOTAL = 4;

const overallMeta: Record<
  PipelineOverallStatus,
  { statusLabel: string; statusText: string; statusHint: string }
> = {
  done: { statusLabel: '已完成', statusText: '全部流程已完成', statusHint: '图文已发布，可查看发布结果' },
  review: {
    statusLabel: '待审核',
    statusText: '图文已生成，等待审核',
    statusHint: '点击「去审核」查看图文并审核',
  },
  running: { statusLabel: '进行中', statusText: '正在生成内容', statusHint: '请耐心等待…' },
  paused: { statusLabel: '已暂停', statusText: '任务已暂停', statusHint: '点击「继续执行」恢复' },
  pending: { statusLabel: '等待中', statusText: '等待启动任务', statusHint: '点击「启动任务」开始执行' },
  failed: { statusLabel: '执行失败', statusText: '执行中断', statusHint: '查看日志后点击「重试」' },
};

export const buildTaskPipeline = (task: AgentTask): TaskPipeline => {
  let firstIncompleteMarked = false;

  const stages: PipelineStage[] = STAGE_META.map((meta) => {
    const rawStatus = task.stages.find((stage) => stage.key === meta.key)?.status ?? 'pending';
    let status: PipelineStageStatus = rawStatus;
    if (task.status === 'failed' && rawStatus !== 'done') {
      const isFirstIncomplete = !firstIncompleteMarked;
      if (isFirstIncomplete) {
        firstIncompleteMarked = true;
      }
      status = isFirstIncomplete ? 'failed' : 'pending';
    }

    const logs = task.stageLogs?.[meta.key] ?? [];
    const doneCount = Math.min(logs.length, STEP_TOTAL);
    const percent = Math.round((doneCount / STEP_TOTAL) * 100);

    const steps: PipelineStep[] = logs.slice(0, STEP_TOTAL).map((log) => ({
      label: log.text,
      time: log.time,
      done: true,
      active: false,
      failed: false,
    }));

    if (status === 'running') {
      steps.push({
        label: '正在执行中…',
        time: '--:--',
        done: false,
        active: true,
        failed: false,
      });
    } else if (status === 'failed') {
      steps.push({
        label: '执行中断，请查看日志',
        time: '--:--',
        done: false,
        active: false,
        failed: true,
      });
    } else if (status === 'pending' && steps.length === 0) {
      steps.push({
        label: '等待该环节执行',
        time: '--:--',
        done: false,
        active: false,
        failed: false,
      });
    }

    return {
      key: meta.key,
      label: meta.label,
      accent: meta.accent,
      percent,
      doneCount,
      totalCount: STEP_TOTAL,
      status,
      steps,
    };
  });

  const totalCount = stages.reduce((sum, stage) => sum + stage.totalCount, 0);
  const doneCount = stages.reduce((sum, stage) => sum + stage.doneCount, 0);
  const percent = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;

  const publishDone = task.stages.find((stage) => stage.key === 'publish')?.status === 'done';
  let overallStatus: PipelineOverallStatus;
  if (task.status === 'failed') {
    overallStatus = 'failed';
  } else if (task.status === 'paused') {
    overallStatus = 'paused';
  } else if (task.status === 'queued') {
    overallStatus = 'pending';
  } else if (task.status === 'running') {
    overallStatus = 'running';
  } else {
    overallStatus = publishDone ? 'done' : 'review';
  }

  const meta = overallMeta[overallStatus];

  return {
    stages,
    overall: {
      percent,
      doneCount,
      totalCount,
      status: overallStatus,
      ...meta,
    },
  };
};
