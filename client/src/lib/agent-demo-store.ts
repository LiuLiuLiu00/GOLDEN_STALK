import { useSyncExternalStore } from 'react';
import { toast } from 'sonner';

export type TaskStatus = 'queued' | 'running' | 'paused' | 'done' | 'failed';
export type StageStatus = 'pending' | 'running' | 'done' | 'failed';
export type StageKey = 'collect' | 'analyze' | 'create' | 'publish';

export interface TaskStage {
  key: StageKey;
  label: string;
  status: StageStatus;
}

export interface TaskLog {
  time: string;
  text: string;
}

export interface AgentTask {
  id: string;
  name: string;
  platform: string;
  audience: string;
  brief: string;
  status: TaskStatus;
  progress: number;
  stages: TaskStage[];
  logs: TaskLog[];
  createdAt: string;
  draftId?: string;
}

export type DraftStatus = 'pending' | 'approved' | 'rejected' | 'published';

export interface AgentDraft {
  id: string;
  taskId: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  platform: string;
  status: DraftStatus;
  rejectReason?: string;
  reviewer?: string;
  reviewedAt?: string;
  createdAt: string;
}

export interface AgentDemoState {
  tasks: AgentTask[];
  drafts: AgentDraft[];
}

const STAGE_DEFS: Array<{ key: StageKey; label: string }> = [
  { key: 'collect', label: '数据采集' },
  { key: 'analyze', label: '选题分析' },
  { key: 'create', label: '图文创作' },
  { key: 'publish', label: '审核发布' },
];

const STAGE_THRESHOLDS: Record<'collect' | 'analyze' | 'create', number> = {
  collect: 25,
  analyze: 55,
  create: 100,
};

const nowTime = (): string =>
  new Date().toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

const pendingStages = (): TaskStage[] =>
  STAGE_DEFS.map((stage) => ({ ...stage, status: 'pending' as StageStatus }));

const stagesForProgress = (progress: number): TaskStage[] =>
  STAGE_DEFS.map((stage) => {
    if (stage.key === 'publish') {
      return { ...stage, status: 'pending' as StageStatus };
    }
    const threshold = STAGE_THRESHOLDS[stage.key];
    if (progress >= threshold) {
      return { ...stage, status: 'done' as StageStatus };
    }
    if (stage.key === 'collect') {
      return { ...stage, status: progress > 0 ? ('running' as StageStatus) : ('pending' as StageStatus) };
    }
    if (stage.key === 'analyze') {
      return {
        ...stage,
        status: progress >= STAGE_THRESHOLDS.collect ? ('running' as StageStatus) : ('pending' as StageStatus),
      };
    }
    return {
      ...stage,
      status: progress >= STAGE_THRESHOLDS.analyze ? ('running' as StageStatus) : ('pending' as StageStatus),
    };
  });

type DraftTemplate = Pick<AgentDraft, 'title' | 'body' | 'tags' | 'images' | 'platform'>;

const DRAFT_TEMPLATES: Record<string, DraftTemplate> = {
  'task-2041': {
    title: '把《荷塘锦鲤》挂在玄关，家里的气质真的变了',
    body:
      '搬进新家后一直觉得玄关少点什么，直到挂上这幅麦秆画《荷塘锦鲤》。\n\n远看是水墨的意境，走近才发现每一片鳞、每一道水纹都是用麦秆一点点拼出来的。自然染色，不褪色也不刺眼，灯光一打会有很温润的光泽。\n\n如果你家也是原木风、新中式，真的建议试试这种有手作温度的挂画。',
    tags: ['#非遗麦秆画', '#家居挂画', '#玄关布置', '#新中式家居'],
    images: ['images/koi-and-lotus.jpg', 'images/room-living-room.jpg', 'images/home-straw-macro.jpg'],
    platform: '小红书',
  },
  'task-2042': {
    title: '客厅挂画怎么选？非遗麦秆画的 3 个搭配思路',
    body:
      '客厅挂画别只盯着印刷画了，看看非遗麦秆画：\n\n1️⃣ 沙发背景墙：选横向构图，留白多更显高级\n2️⃣ 玄关端景：小幅竖构图，一盏射灯就有氛围\n3️⃣ 茶室书房：山水、仙鹤题材，安静又有讲究\n\n所有作品都是手工制作，每一幅的麦秆纹理都独一无二。',
    tags: ['#客厅挂画', '#麦秆画', '#软装搭配', '#非遗手作'],
    images: ['images/crane-at-dawn.jpg', 'images/room-living-room.jpg', 'images/mountain-mist-no-3.jpg'],
    platform: '小红书',
  },
  'task-2043': {
    title: '一把麦秆，如何变成一只猛虎？',
    body:
      '在河南开封，麦秆画已经传了好几代人。\n\n选秆、浸泡、剖丝、染色、熨平、粘贴……一幅作品要走完 8 道工序。虎毛的层次全靠一根根麦秆的走向来表现，所以每一幅《虎啸》都带着手艺人独有的手感。\n\n想看看制作过程的细节图，评论区告诉我。',
    tags: ['#麦秆画', '#非遗技艺', '#手工艺', '#东方美学'],
    images: ['images/tiger-in-tall-grass.jpg', 'images/heritage-process-06-sketch.jpg', 'images/heritage-process-05-flatten-burnish.jpg'],
    platform: '抖音图文',
  },
  'task-2044': {
    title: '送外国朋友的中国礼物，我选了麦秆画',
    body:
      '朋友从国外来，想带点不一样的中国味道。最后选了《柿柿如意》麦秆画——\n\n· 纯手工，有非遗的底子\n· 寓意好：事事如意\n· 轻便好带，带框送人有仪式感\n\n比常见的摆件更有记忆点，也更好讲背后的故事。',
    tags: ['#中国礼物', '#非遗文创', '#柿柿如意', '#文化交流'],
    images: ['images/persimmon-branch.jpg', 'images/harvest-moon.jpg', 'images/home-craft-hands.jpg'],
    platform: '小红书',
  },
};

const FALLBACK_TEMPLATE: DraftTemplate = {
  title: '麦秆画手作故事：来自田野的东方美学',
  body:
    '麦秆画是中国民间独具特色的传统手工艺之一。\n\n从麦秆选料、处理到拼贴成画，每一步都靠手工完成。画面里的山水、花鸟都带着自然的光泽与纹理。\n\n想了解更多作品细节，欢迎私信咨询。',
  tags: ['#非遗麦秆画', '#东方美学', '#手作'],
  images: ['images/peony-in-full-bloom.jpg', 'images/home-straw-macro.jpg', 'images/room-gallery.jpg'],
  platform: '小红书',
};

const initialTasks: AgentTask[] = [
  {
    id: 'task-2041',
    name: '《荷塘锦鲤》场景种草 · 小红书',
    platform: '小红书',
    audience: '25-40 岁新中式家居爱好者',
    brief: '围绕《荷塘锦鲤》做场景种草，突出手工质感与玄关搭配',
    status: 'done',
    progress: 100,
    stages: stagesForProgress(100),
    logs: [
      { time: '09:32:10', text: '任务已创建，等待启动' },
      { time: '09:32:28', text: '数据采集完成：抓取 36 条家居挂画高互动笔记' },
      { time: '09:33:05', text: '选题分析完成：锁定「玄关搭配」「手工质感」两个角度' },
      { time: '09:34:40', text: '图文草稿生成完成，已送入人工审核' },
    ],
    createdAt: '今天 09:32',
    draftId: 'draft-101',
  },
  {
    id: 'task-2042',
    name: '客厅挂画搭配攻略 · 小红书',
    platform: '小红书',
    audience: '刚装修完、正在选软装的年轻家庭',
    brief: '输出客厅挂画搭配方法论，自然带出麦秆画产品',
    status: 'queued',
    progress: 0,
    stages: pendingStages(),
    logs: [{ time: '09:40:02', text: '任务已创建，等待启动' }],
    createdAt: '今天 09:40',
  },
  {
    id: 'task-2043',
    name: '麦秆画工艺揭秘 · 抖音图文',
    platform: '抖音图文',
    audience: '对非遗、手工艺感兴趣的用户',
    brief: '用工艺过程拆解做内容，突出 8 道工序与手作细节',
    status: 'paused',
    progress: 60,
    stages: stagesForProgress(60),
    logs: [
      { time: '09:45:12', text: '任务已启动' },
      { time: '09:45:40', text: '数据采集完成：抓取 28 条非遗手工艺热门内容' },
      { time: '09:46:18', text: '选题分析完成：锁定「工艺揭秘」内容角度' },
      { time: '09:46:55', text: '任务已暂停，等待人工继续' },
    ],
    createdAt: '今天 09:45',
  },
  {
    id: 'task-2044',
    name: '东方美学礼品 · 公众号图文',
    platform: '公众号',
    audience: '有送礼需求的商务与海外华人用户',
    brief: '以「送外国朋友的中国礼物」为切口做礼品推荐',
    status: 'failed',
    progress: 25,
    stages: stagesForProgress(25).map((stage) =>
      stage.key === 'collect' ? { ...stage, status: 'done' as StageStatus } : stage,
    ),
    logs: [
      { time: '09:50:01', text: '任务已启动' },
      { time: '09:50:26', text: '数据采集完成，开始分析选题' },
      { time: '09:50:44', text: '执行失败：数据源限流，请稍后重试' },
    ],
    createdAt: '今天 09:50',
  },
];

const initialDrafts: AgentDraft[] = [
  {
    id: 'draft-101',
    taskId: 'task-2041',
    title: DRAFT_TEMPLATES['task-2041'].title,
    body: DRAFT_TEMPLATES['task-2041'].body,
    tags: DRAFT_TEMPLATES['task-2041'].tags,
    images: DRAFT_TEMPLATES['task-2041'].images,
    platform: '小红书',
    status: 'pending',
    createdAt: '今天 09:34',
  },
  {
    id: 'draft-102',
    taskId: 'task-2042',
    title: DRAFT_TEMPLATES['task-2042'].title,
    body: DRAFT_TEMPLATES['task-2042'].body,
    tags: DRAFT_TEMPLATES['task-2042'].tags,
    images: DRAFT_TEMPLATES['task-2042'].images,
    platform: '小红书',
    status: 'pending',
    createdAt: '今天 10:02',
  },
  {
    id: 'draft-103',
    taskId: 'task-2043',
    title: DRAFT_TEMPLATES['task-2043'].title,
    body: DRAFT_TEMPLATES['task-2043'].body,
    tags: DRAFT_TEMPLATES['task-2043'].tags,
    images: DRAFT_TEMPLATES['task-2043'].images,
    platform: '抖音图文',
    status: 'pending',
    createdAt: '今天 10:18',
  },
  {
    id: 'draft-104',
    taskId: 'task-2044',
    title: DRAFT_TEMPLATES['task-2044'].title,
    body: DRAFT_TEMPLATES['task-2044'].body,
    tags: DRAFT_TEMPLATES['task-2044'].tags,
    images: DRAFT_TEMPLATES['task-2044'].images,
    platform: '小红书',
    status: 'pending',
    createdAt: '今天 10:26',
  },
  {
    id: 'draft-105',
    taskId: 'task-2037',
    title: '家里那面空墙，被一幅麦秆画救活了',
    body:
      '装修完最头疼的就是沙发墙。挂了很多画都觉得差点意思，最后换成了麦秆画《仙鹤》。\n\n阳光照进来的时候，麦秆的纹理会沙沙地反光，很安静、很耐看。',
    tags: ['#家居软装', '#麦秆画', '#沙发墙'],
    images: ['images/heron-and-moon.jpg', 'images/room-art-studio.jpg'],
    platform: '小红书',
    status: 'approved',
    reviewer: '运营管理员',
    reviewedAt: '今天 10:05',
    createdAt: '今天 09:12',
  },
  {
    id: 'draft-106',
    taskId: 'task-2036',
    title: '麦秆画工艺 8 步全记录',
    body:
      '从选麦秆到装裱，一幅麦秆画要经历很多道工序。这篇把每一步都拍了下来，适合涨知识。',
    tags: ['#非遗', '#麦秆画工艺'],
    images: ['images/heritage-process-01-harvest.jpg', 'images/heritage-process-02-select-clean.jpg'],
    platform: '公众号',
    status: 'rejected',
    rejectReason: '封面图不够清晰，正文偏短',
    reviewer: '运营管理员',
    reviewedAt: '今天 09:58',
    createdAt: '今天 09:05',
  },
  {
    id: 'draft-107',
    taskId: 'task-2035',
    title: '《柿柿如意》上线｜挂在家里讨个好彩头',
    body:
      '新作《柿柿如意》上架。柿子谐音「事」，寓意事事如意。手工麦秆拼贴，暖金色调很适合秋冬的家。',
    tags: ['#柿柿如意', '#新中式', '#非遗手作'],
    images: ['images/persimmon-branch.jpg', 'images/harvest-moon.jpg'],
    platform: '小红书',
    status: 'published',
    reviewer: '运营管理员',
    reviewedAt: '今天 08:40',
    createdAt: '今天 08:20',
  },
];

let state: AgentDemoState = {
  tasks: initialTasks,
  drafts: initialDrafts,
};

const listeners = new Set<() => void>();

const emit = (next: AgentDemoState): void => {
  state = next;
  listeners.forEach((listener) => listener());
};

const subscribe = (listener: () => void): (() => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getSnapshot = (): AgentDemoState => state;

export const useAgentDemo = (): AgentDemoState =>
  useSyncExternalStore(subscribe, getSnapshot, getSnapshot);

const timers = new Map<string, ReturnType<typeof setInterval>>();

const patchTask = (taskId: string, patch: Partial<AgentTask>): AgentTask[] =>
  state.tasks.map((task) => (task.id === taskId ? { ...task, ...patch } : task));

const appendLog = (task: AgentTask, text: string): TaskLog[] => [
  ...task.logs,
  { time: nowTime(), text },
];

const clearTimer = (taskId: string): void => {
  const timer = timers.get(taskId);
  if (timer) {
    clearInterval(timer);
    timers.delete(taskId);
  }
};

const buildDraft = (task: AgentTask): AgentDraft => {
  const template = DRAFT_TEMPLATES[task.id] ?? {
    ...FALLBACK_TEMPLATE,
    title: `${task.name} · 图文草稿`,
    platform: task.platform,
  };
  return {
    id: `draft-${Date.now()}`,
    taskId: task.id,
    title: template.title,
    body: template.body,
    tags: template.tags,
    images: template.images,
    platform: template.platform || task.platform,
    status: 'pending',
    createdAt: '刚刚',
  };
};

const tickTask = (taskId: string): void => {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || task.status !== 'running') {
    clearTimer(taskId);
    return;
  }

  const nextProgress = Math.min(100, task.progress + 7);
  const logs = [...task.logs];

  if (task.progress < STAGE_THRESHOLDS.collect && nextProgress >= STAGE_THRESHOLDS.collect) {
    logs.push({ time: nowTime(), text: '数据采集完成：已汇总 30+ 条高互动内容线索' });
  }
  if (task.progress < STAGE_THRESHOLDS.analyze && nextProgress >= STAGE_THRESHOLDS.analyze) {
    logs.push({ time: nowTime(), text: '选题分析完成：已锁定 2 个内容角度' });
  }

  if (nextProgress >= 100) {
    clearTimer(taskId);
    const draft = buildDraft(task);
    const finishLogs: TaskLog[] = [
      ...logs,
      { time: nowTime(), text: '图文草稿生成完成，已送入人工审核' },
    ];
    const tasks = patchTask(taskId, {
      status: 'done',
      progress: 100,
      stages: stagesForProgress(100),
      logs: finishLogs,
      draftId: draft.id,
    });
    emit({ tasks, drafts: [draft, ...state.drafts] });
    toast.success(`「${task.name}」草稿已生成，进入内容审核`, {
      description: '可以到「内容审核」中查看图文并审核',
    });
    return;
  }

  const tasks = patchTask(taskId, {
    progress: nextProgress,
    stages: stagesForProgress(nextProgress),
    logs,
  });
  emit({ tasks, drafts: state.drafts });
};

export const startTask = (taskId: string): void => {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || task.status === 'running' || task.status === 'done') {
    return;
  }

  clearTimer(taskId);

  const isRetry = task.status === 'failed';
  const isResume = task.status === 'paused';
  const progress = isRetry ? 0 : task.progress;
  const stages = isRetry ? pendingStages() : stagesForProgress(progress);
  const logs = isResume
    ? appendLog(task, '人工继续任务，恢复执行')
    : isRetry
      ? appendLog(task, '人工重新启动任务')
      : appendLog(task, '人工启动任务，智能体团队开始执行');

  emit({
    tasks: patchTask(taskId, {
      status: 'running',
      progress,
      stages,
      logs,
    }),
    drafts: state.drafts,
  });

  timers.set(
    taskId,
    setInterval(() => tickTask(taskId), 650),
  );
};

export const pauseTask = (taskId: string): void => {
  const task = state.tasks.find((item) => item.id === taskId);
  if (!task || task.status !== 'running') {
    return;
  }
  clearTimer(taskId);
  emit({
    tasks: patchTask(taskId, {
      status: 'paused',
      logs: appendLog(task, '人工暂停任务，等待继续'),
    }),
    drafts: state.drafts,
  });
};

export const createTask = (input: {
  name: string;
  platform: string;
  audience: string;
  brief: string;
}): string => {
  const id = `task-${Date.now()}`;
  const task: AgentTask = {
    id,
    name: input.name.trim(),
    platform: input.platform,
    audience: input.audience.trim(),
    brief: input.brief.trim(),
    status: 'queued',
    progress: 0,
    stages: pendingStages(),
    logs: [{ time: nowTime(), text: '人工创建任务，等待启动' }],
    createdAt: '刚刚',
  };
  emit({ tasks: [task, ...state.tasks], drafts: state.drafts });
  return id;
};

export const approveDraft = (draftId: string): void => {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft || draft.status !== 'pending') {
    return;
  }
  const tasks = state.tasks.map((task) => {
    if (task.id !== draft.taskId) {
      return task;
    }
    return {
      ...task,
      logs: appendLog(task, '图文审核通过，等待发布'),
    };
  });
  emit({
    tasks,
    drafts: state.drafts.map((item) =>
      item.id === draftId
        ? {
            ...item,
            status: 'approved' as DraftStatus,
            reviewer: '运营管理员',
            reviewedAt: '刚刚',
            rejectReason: undefined,
          }
        : item,
    ),
  });
  toast.success('已通过审核，进入待发布');
};

export const rejectDraft = (draftId: string, reason: string): void => {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft || draft.status !== 'pending') {
    return;
  }
  const tasks = state.tasks.map((task) => {
    if (task.id !== draft.taskId) {
      return task;
    }
    return {
      ...task,
      logs: appendLog(task, `图文被驳回：${reason}，已退回创作环节`),
    };
  });
  emit({
    tasks,
    drafts: state.drafts.map((item) =>
      item.id === draftId
        ? {
            ...item,
            status: 'rejected' as DraftStatus,
            reviewer: '运营管理员',
            reviewedAt: '刚刚',
            rejectReason: reason,
          }
        : item,
    ),
  });
  toast.warning('已驳回，草稿退回创作环节');
};

export const resubmitDraft = (draftId: string): void => {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft || draft.status !== 'rejected') {
    return;
  }
  emit({
    tasks: state.tasks,
    drafts: state.drafts.map((item) =>
      item.id === draftId
        ? {
            ...item,
            status: 'pending' as DraftStatus,
            reviewer: undefined,
            reviewedAt: undefined,
            rejectReason: undefined,
          }
        : item,
    ),
  });
  toast.success('已重新送审');
};

export const publishDraft = (draftId: string): void => {
  const draft = state.drafts.find((item) => item.id === draftId);
  if (!draft || draft.status !== 'approved') {
    return;
  }
  const tasks = state.tasks.map((task) => {
    if (task.id !== draft.taskId) {
      return task;
    }
    return {
      ...task,
      stages: task.stages.map((stage) =>
        stage.key === 'publish' ? { ...stage, status: 'done' as StageStatus } : stage,
      ),
      logs: appendLog(task, `已发布至${draft.platform}`),
    };
  });
  emit({
    tasks,
    drafts: state.drafts.map((item) =>
      item.id === draftId ? { ...item, status: 'published' as DraftStatus } : item,
    ),
  });
  toast.success(`已发布至${draft.platform}`);
};

export const getTaskStatusMeta = (
  status: TaskStatus,
): { label: string; className: string; dotClassName: string } => {
  switch (status) {
    case 'queued':
      return { label: '待开始', className: 'bg-stone-100 text-stone-600 border-stone-200', dotClassName: 'bg-stone-400' };
    case 'running':
      return { label: '执行中', className: 'bg-amber-50 text-amber-700 border-amber-200', dotClassName: 'bg-amber-500 animate-pulse' };
    case 'paused':
      return { label: '已暂停', className: 'bg-sky-50 text-sky-700 border-sky-200', dotClassName: 'bg-sky-500' };
    case 'done':
      return { label: '已完成', className: 'bg-emerald-50 text-emerald-700 border-emerald-200', dotClassName: 'bg-emerald-500' };
    case 'failed':
      return { label: '执行失败', className: 'bg-rose-50 text-rose-700 border-rose-200', dotClassName: 'bg-rose-500' };
  }
};

export const getDraftStatusMeta = (
  status: DraftStatus,
): { label: string; className: string } => {
  switch (status) {
    case 'pending':
      return { label: '待审核', className: 'bg-amber-50 text-amber-700 border-amber-200' };
    case 'approved':
      return { label: '已通过 · 待发布', className: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
    case 'rejected':
      return { label: '已驳回', className: 'bg-rose-50 text-rose-700 border-rose-200' };
    case 'published':
      return { label: '已发布', className: 'bg-sky-50 text-sky-700 border-sky-200' };
  }
};
