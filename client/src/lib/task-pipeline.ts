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

const STAGE_DEFS: Array<{
  key: PipelineStageKey;
  label: string;
  accent: string;
  steps: string[];
}> = [
  {
    key: 'collect',
    label: '数据采集',
    accent: '#8c422c',
    steps: ['采集热门内容', '抓取 128 条', '筛选高互动样本', '请求完成'],
  },
  {
    key: 'analyze',
    label: '选题分析',
    accent: '#a85a26',
    steps: ['加载选题模型', '识别爆款关键词', '计算互动概率', '生成分析报告'],
  },
  {
    key: 'create',
    label: '图文创作',
    accent: '#c08a3e',
    steps: ['生成标题', '撰写正文段落', '匹配封面素材', '输出图文草稿'],
  },
  {
    key: 'publish',
    label: '审核发布',
    accent: '#6f7a52',
    steps: ['检查内容安全', '校验发布状态', '等待发布队列', '发布结果确认'],
  },
];

const clamp01 = (value: number): number => Math.max(0, Math.min(1, value));

const parseBaseSeconds = (task: AgentTask): number => {
  for (const log of task.logs) {
    const match = /^(\d{2}):(\d{2}):(\d{2})$/.exec(log.time.trim());
    if (match) {
      return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
    }
  }
  return 9 * 3600 + 32 * 60;
};

const formatSeconds = (value: number): string => {
  const seconds = ((value % 86400) + 86400) % 86400;
  const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return hh + ':' + mm + ':' + ss;
};

const stageRatio = (task: AgentTask, key: PipelineStageKey): number => {
  const progress = task.progress;
  if (key === 'collect') return clamp01(progress / 25);
  if (key === 'analyze') return clamp01((progress - 25) / 30);
  if (key === 'create') return clamp01((progress - 55) / 45);
  const publishStatus = task.stages.find((stage) => stage.key === 'publish')?.status;
  return publishStatus === 'done' ? 1 : 0;
};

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
  const baseSeconds = parseBaseSeconds(task);
  let firstIncompleteMarked = false;

  const stages: PipelineStage[] = STAGE_DEFS.map((def, stageIndex) => {
    const rawStatus = task.stages.find((stage) => stage.key === def.key)?.status ?? 'pending';
    const ratio = stageRatio(task, def.key);
    let doneCount = Math.round(ratio * 4);

    let status: PipelineStageStatus = rawStatus;
    if (task.status === 'failed' && rawStatus !== 'done') {
      const isFirstIncomplete = !firstIncompleteMarked;
      if (isFirstIncomplete) {
        firstIncompleteMarked = true;
      }
      status = isFirstIncomplete ? 'failed' : 'pending';
    }

    if (status === 'done') {
      doneCount = 4;
    } else if (status === 'failed') {
      doneCount = Math.min(doneCount, 1);
    } else if (status === 'running') {
      doneCount = Math.max(1, Math.min(3, doneCount));
    } else {
      doneCount = 0;
    }

    const percent = doneCount * 25;

    const steps: PipelineStep[] = def.steps.map((label, stepIndex) => {
      const stepTime = formatSeconds(baseSeconds + (stageIndex * 4 + stepIndex) * 11 + stageIndex * 9);
      const done = stepIndex < doneCount;
      const failed = status === 'failed' && stepIndex === 0;
      const active = status === 'running' && stepIndex === doneCount;
      return {
        label,
        time: done || active || failed ? stepTime : '--:--',
        done,
        active,
        failed,
      };
    });

    return {
      key: def.key,
      label: def.label,
      accent: def.accent,
      percent,
      doneCount,
      totalCount: 4,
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
