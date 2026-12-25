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

export interface StageLog {
  time: string;
  text: string;
}

export interface AgentTask {
  id: string;
  name: string;
  platform: string;
  style?: string;
  audience: string;
  brief: string;
  status: TaskStatus;
  progress: number;
  stages: TaskStage[];
  logs: TaskLog[];
  /** 各阶段动态生成的步骤日志（数据采集 / 选题分析 / 图文创作 / 审核发布） */
  stageLogs?: Record<StageKey, StageLog[]>;
  createdAt: string;
  draftId?: string;
  /** 对应的预制图文 id，生成草稿时沿用其文案与图片 */
  presetId?: string;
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

type StageLogMap = Record<StageKey, StageLog[]>;

const STAGE_LOG_THRESHOLDS: Record<'collect' | 'analyze' | 'create', number[]> = {
  collect: [1, 8, 16, 25],
  analyze: [25, 35, 45, 55],
  create: [55, 68, 82, 100],
};

const emptyStageLogs = (): StageLogMap => ({
  collect: [],
  analyze: [],
  create: [],
  publish: [],
});

const hashSeed = (text: string): number => {
  let hash = 2166136261;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
};

const makeRng = (seed: number): (() => number) => {
  let state = seed || 1;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
};

const randInt = (rng: () => number, min: number, max: number): number =>
  Math.floor(rng() * (max - min + 1)) + min;

const KEYWORD_POOL = [
  '新中式家居',
  '玄关挂画',
  '非遗手作',
  '原木风',
  '麦秆画',
  '送礼推荐',
  '家居软装',
  '东方美学',
];

const buildStagePlans = (task: AgentTask): Record<StageKey, string[]> => {
  const rng = makeRng(hashSeed(task.id + '|' + task.name));
  const fetched = randInt(rng, 86, 168);
  const picked = randInt(rng, 20, 42);
  const keyword = KEYWORD_POOL[randInt(rng, 0, KEYWORD_POOL.length - 1)];
  const probability = randInt(rng, 62, 93);
  const bodyLength = randInt(rng, 260, 520);
  const coverCount = 3 + randInt(rng, 0, 2);
  return {
    collect: [
      '采集热门内容',
      `抓取 ${fetched} 条笔记线索`,
      `筛选出 ${picked} 条高互动样本`,
      '请求完成',
    ],
    analyze: [
      '加载选题模型',
      `识别爆款关键词：${keyword}`,
      `计算互动概率 ${probability}%`,
      '生成分析报告',
    ],
    create: [
      '生成标题',
      `撰写正文段落（${bodyLength} 字）`,
      `匹配封面与配图 ${coverCount} 张`,
      '输出图文草稿',
    ],
    publish: ['检查内容安全', '校验发布状态', '等待发布队列', '发布结果确认'],
  };
};

const secondsFromTime = (value: string): number => {
  const match = /^(\d{1,2}):(\d{2}):(\d{2})$/.exec(String(value || '').trim());
  if (!match) return 9 * 3600 + 30 * 60;
  return Number(match[1]) * 3600 + Number(match[2]) * 60 + Number(match[3]);
};

const timeFromSeconds = (value: number): string => {
  const seconds = ((value % 86400) + 86400) % 86400;
  const hh = String(Math.floor(seconds / 3600)).padStart(2, '0');
  const mm = String(Math.floor(seconds / 60) % 60).padStart(2, '0');
  const ss = String(seconds % 60).padStart(2, '0');
  return hh + ':' + mm + ':' + ss;
};

const hydrateStageLogs = (task: AgentTask): AgentTask => {
  const plans = buildStagePlans(task);
  const base = task.logs.length ? secondsFromTime(task.logs[0].time) : 9 * 3600 + 30 * 60;
  const block = emptyStageLogs();
  let cursor = 0;
  (['collect', 'analyze', 'create'] as const).forEach((key) => {
    const thresholds = STAGE_LOG_THRESHOLDS[key];
    for (let index = 0; index < thresholds.length; index += 1) {
      if (thresholds[index] <= task.progress) {
        block[key].push({ time: timeFromSeconds(base + cursor * 11), text: plans[key][index] });
        cursor += 1;
      }
    }
  });
  return { ...task, stageLogs: block };
};

const appendStageSteps = (task: AgentTask, from: number, to: number): StageLogMap => {
  const current = task.stageLogs ?? emptyStageLogs();
  const plans = buildStagePlans(task);
  const next: StageLogMap = {
    collect: [...current.collect],
    analyze: [...current.analyze],
    create: [...current.create],
    publish: [...current.publish],
  };
  (['collect', 'analyze', 'create'] as const).forEach((key) => {
    const thresholds = STAGE_LOG_THRESHOLDS[key];
    for (let index = 0; index < thresholds.length; index += 1) {
      const threshold = thresholds[index];
      if (from < threshold && to >= threshold && next[key].length <= index) {
        next[key].push({ time: nowTime(), text: plans[key][index] });
      }
    }
  });
  return next;
};

const appendPublishSteps = (task: AgentTask, count: number): StageLogMap => {
  const current = task.stageLogs ?? emptyStageLogs();
  const plans = buildStagePlans(task);
  const next: StageLogMap = { ...current, publish: [...current.publish] };
  for (let index = next.publish.length; index < Math.min(4, count); index += 1) {
    next.publish.push({ time: nowTime(), text: plans.publish[index] });
  }
  return next;
};

type DraftTemplate = Pick<AgentDraft, 'title' | 'body' | 'tags' | 'images' | 'platform'>;

const DRAFT_TEMPLATES: Record<string, DraftTemplate> = {
  'task-2041': {
    title: '客厅边柜别摆满，留个位置给鹦鹉',
    body:
      '客厅边柜最容易越摆越满：香薰、相框、遥控器、随手放的小物……最后没有一样看得清。\n\n其实留出一块干净的位置，靠墙立一幅画，柜面马上就有重心了。\n\n分享一幅麦秆画「鹦鹉」的局部：浅金、棕褐、米白几种颜色分层剪贴，羽毛一片压着一片，近看有很清楚的手工痕迹；深色底把羽色衬得很亮。\n\n🦜 边柜怎么摆更好看\n· 单幅靠墙：画底离柜面留出一掌左右，别让摆件顶到画框；\n· 边柜 + 台灯 + 小花瓶：画略高于台灯，左右各留一点空；\n· 摆件做减法：同色系、两三件就够，把视觉中心留给画；\n· 选择上：边柜上方更适合竖幅，单幅或两幅并排，按柜子长度定。\n\n🦜 问价与定制\n① 评论区回「边柜 + 大致柜长」，或直接私信；\n② 统一回复多种规格，私信问价；\n③ 想换题材、改尺寸、做成双联，私信说清用途，图样与交期以工作室确认为准。\n\n第4张是「客厅边柜摆场清单」，点收藏，摆之前照着比一比，再私信问尺寸和价格。',
    tags: ['#客厅边柜', '#客厅布置', '#原木风家居', '#新中式家居', '#麦秆画', '#手工挂画', '#家居软装', '#GOLDEN STALK'],
    images: ['images/xhs-parrot-1.jpg', 'images/xhs-parrot-2.jpg', 'images/xhs-parrot-3.jpg', 'images/xhs-parrot-4.jpg'],
    platform: '小红书',
  },
  'task-2042': {
    title: '乔迁开业送什么？送幅公鸡图个大吉',
    body:
      '朋友乔迁、公司开业，最费脑的不是去不去，是带什么。\n\n果篮吃两天就没了，摆件容易撞款，还占地方。送一幅能上墙的手工画，放在新家、新办公室里，能留很多年。\n\n分享一幅麦秆画「公鸡」：深色底，公鸡立在草坡上，尾羽一片片向外展开，鸡冠是暗红的一点颜色，很抓眼。\n\n🎁 为什么适合乔迁 / 开业\n· 题材不撞款：禽鸟题材有好彩头，比批量生产的摆件更有心思；\n· 好摆放：玄关、客厅、前台、办公室都能挂；\n· 民俗说法：「鸡」谐音「吉」，取个「大吉」的彩头。这是一种老说法，不涉及任何资质或功效。\n\n🎁 送礼前先问三件事\n① 对方新家/新办公室是什么风格（深色底更搭新中式、原木风）；\n② 准备挂在哪儿、墙面多大（决定选多大规格）；\n③ 是否需要贺卡、礼盒包装——这些要提前确认能不能做。\n\n📦 企业批量 / 定制\n公司开业、年会礼、客户答谢需要多幅，或其他题材，私信说清场合和数量，我们按多种规格回复；图样、交期与包装方式以工作室确认后为准，不在评论区报价。\n\n第4张是「礼赠场合对照清单」，送之前可以点收藏，照着对一遍。想了解怎么定制、怎么问价，看评论区首评或直接私信。',
    tags: ['#乔迁礼物', '#开业礼物', '#企业礼品', '#送领导', '#手工挂画', '#麦秆画', '#新中式家居', '#送礼推荐', '#GOLDEN STALK'],
    images: ['images/xhs-rooster-1.jpg', 'images/xhs-rooster-2.jpg', 'images/xhs-rooster-3.jpg', 'images/xhs-rooster-4.jpg'],
    platform: '小红书',
  },
  'task-2043': {
    title: '进门第一眼别空着，玄关挂一幅鹿',
    body:
      '装修完入住，最容易空着的那面墙，往往是玄关正对门的位置。\n\n鞋柜有了，换鞋凳有了，墙上还是一片白。客人一进门，第一眼看到的就是它。\n\n分享一幅麦秆画「鹿」，就是适合挂在玄关正对墙的那种安静气质。\n\n🦌 远看\n深色底衬着一只浅金到棕褐的鹿，鹿角向上舒展，在深色底上很提气。\n\n🦌 近看\n鹿身是深浅不一的麦秆一层层拼出来的，斑纹有高有低；脚下是一片麦秆拼的草坡，草叶向外散开。\n\n🌿 一点民俗说法\n「鹿」谐音「禄」，老辈人爱图个好彩头。挂玄关，是给自己进门一个好心情，不夸大、不承诺什么。\n\n📌 怎么挂更好看\n玄关正对墙建议单幅竖挂，旁边留白，别和鞋柜上的小物堆在一起；墙面比较宽，先量好宽度再选规格。\n\n📌 怎么问价、怎么定制\n① 评论区告诉我「玄关 + 大致墙面宽度」，或直接私信；\n② 统一回复多种规格与报价，不在评论区写价格；\n③ 想换题材、改尺寸或做礼赠，私信说清场合，图样与交期由工作室确认后答复。\n\n第4张是整理好的「玄关挂画位置对照清单」，可以点收藏，量墙面时照着对一遍，再来私信问价。',
    tags: ['#玄关挂画', '#新中式家居', '#麦秆画', '#手工挂画', '#家居装饰画', '#原木风家居', '#进门玄关', '#GOLDEN STALK'],
    images: ['images/xhs-deer-1.jpg', 'images/xhs-deer-2.jpg', 'images/xhs-deer-3.jpg', 'images/xhs-deer-4.jpg'],
    platform: '小红书',
  },
  'task-2044': {
    title: '玄关挂一幅奔马，进门就有劲儿',
    body:
      '玄关那面墙，挂什么最能定调？\n\n我投奔马一票。\n\n这匹马是侧身奔跃的姿态，鬃毛和马尾向两边扬开，一路铺到画面边缘；马身用浅色麦秆铺出筋骨的走向，鬃毛用深褐色的麦秆一层层压出风的方向。四条腿和蹄下的草坡，收得干净利落。\n\n马在传统里常被当作进取、顺遂的彩头，挂书房、玄关、办公室都不违和；送正在创业或刚升迁的朋友，也比送摆件更耐看。\n\n你会把它挂在进门处，还是书桌正对面？',
    tags: ['#玄关挂画', '#书房装饰', '#麦秆画', '#手工挂画', '#新中式家居', '#马到成功', '#GOLDEN STALK'],
    images: ['images/xhs-horse-1.jpg', 'images/xhs-horse-2.jpg', 'images/xhs-horse-3.jpg', 'images/xhs-horse-4.jpg'],
    platform: '小红书',
  },
};

export interface PresetPost extends DraftTemplate {
  id: string;
  name: string;
  audience: string;
  brief: string;
}

/** 四篇已编辑好的预制图文，新任务按顺序轮流使用 */
export const PRESET_POSTS: PresetPost[] = [
  {
    id: 'preset-parrot',
    name: '客厅边柜留白 · 鹦鹉麦秆画 · 小红书',
    audience: '喜欢原木风、新中式家居的业主',
    brief: '以客厅边柜摆场为切口，展示麦秆画「鹦鹉」的层次与手工细节',
    ...DRAFT_TEMPLATES['task-2041'],
  },
  {
    id: 'preset-rooster',
    name: '乔迁开业送礼 · 公鸡麦秆画 · 小红书',
    audience: '有乔迁、开业送礼需求的个人与企业',
    brief: '围绕乔迁与开业送礼场景，突出「公鸡」题材与「大吉」彩头',
    ...DRAFT_TEMPLATES['task-2042'],
  },
  {
    id: 'preset-deer',
    name: '玄关挂鹿 · 进门第一眼 · 小红书',
    audience: '刚装修完、玄关墙面还空着的业主',
    brief: '以玄关正对墙为场景，分享麦秆画「鹿」的远看与近看细节',
    ...DRAFT_TEMPLATES['task-2043'],
  },
  {
    id: 'preset-horse',
    name: '玄关奔马定调 · 小红书',
    audience: '注重家居风格、有书房装饰需求的用户',
    brief: '用奔马姿态定调玄关，讲麦秆手工层次与进取彩头',
    ...DRAFT_TEMPLATES['task-2044'],
  },
];

let presetCursor = 0;

export const getNextPresetPost = (): PresetPost => PRESET_POSTS[presetCursor % PRESET_POSTS.length];

export const getPresetPost = (presetId?: string): PresetPost | undefined =>
  PRESET_POSTS.find((post) => post.id === presetId);

const consumeNextPresetPost = (): PresetPost => {
  const preset = PRESET_POSTS[presetCursor % PRESET_POSTS.length];
  presetCursor += 1;
  return preset;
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
    name: '客厅边柜留白 · 鹦鹉麦秆画 · 小红书',
    platform: '小红书',
    style: '默认',
    audience: '喜欢原木风、新中式家居的业主',
    brief: '以客厅边柜摆场为切口，展示麦秆画「鹦鹉」的层次与手工细节',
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
    presetId: 'preset-parrot',
  },
  {
    id: 'task-2042',
    name: '乔迁开业送礼 · 公鸡麦秆画 · 小红书',
    platform: '小红书',
    style: '默认',
    audience: '有乔迁、开业送礼需求的个人与企业',
    brief: '围绕乔迁与开业送礼场景，突出「公鸡」题材与「大吉」彩头',
    status: 'queued',
    progress: 0,
    stages: pendingStages(),
    logs: [{ time: '09:40:02', text: '任务已创建，等待启动' }],
    createdAt: '今天 09:40',
    presetId: 'preset-rooster',
  },
  {
    id: 'task-2043',
    name: '玄关挂鹿 · 进门第一眼 · 小红书',
    platform: '小红书',
    style: '默认',
    audience: '刚装修完、玄关墙面还空着的业主',
    brief: '以玄关正对墙为场景，分享麦秆画「鹿」的远看与近看细节',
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
    presetId: 'preset-deer',
  },
  {
    id: 'task-2044',
    name: '玄关奔马定调 · 小红书',
    platform: '小红书',
    style: '默认',
    audience: '注重家居风格、有书房装饰需求的用户',
    brief: '用奔马姿态定调玄关，讲麦秆手工层次与进取彩头',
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
    presetId: 'preset-horse',
  },
];

const seededInitialTasks: AgentTask[] = initialTasks.map(hydrateStageLogs);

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
    platform: '小红书',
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
  tasks: seededInitialTasks,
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
  const template = getPresetPost(task.presetId) ?? DRAFT_TEMPLATES[task.id] ?? {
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
  const stageLogs = appendStageSteps(task, task.progress, nextProgress);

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
      stageLogs,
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
    stageLogs,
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
  const stageLogs = isRetry ? emptyStageLogs() : task.stageLogs ?? emptyStageLogs();

  emit({
    tasks: patchTask(taskId, {
      status: 'running',
      progress,
      stages,
      logs,
      stageLogs,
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
  style?: string;
  audience: string;
  brief: string;
}): string => {
  const id = `task-${Date.now()}`;
  const preset = consumeNextPresetPost();
  const style =
    input.platform === '小红书' ? input.style?.trim() || '默认' : input.style?.trim() || undefined;
  const task: AgentTask = {
    id,
    name: input.name.trim(),
    platform: input.platform,
    style,
    audience: input.audience.trim(),
    brief: input.brief.trim(),
    status: 'queued',
    progress: 0,
    stages: pendingStages(),
    logs: [
      {
        time: nowTime(),
        text: input.platform === '小红书' ? `人工创建任务，发布风格：${style}` : '人工创建任务，等待启动',
      },
    ],
    createdAt: '刚刚',
    presetId: preset.id,
    stageLogs: emptyStageLogs(),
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
      stageLogs: appendPublishSteps(task, 2),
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
      stageLogs: appendPublishSteps(task, 4),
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
