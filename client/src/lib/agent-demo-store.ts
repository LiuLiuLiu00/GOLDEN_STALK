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
    title: 'Do not crowd your sideboard — leave a spot for a parrot',
    body:
      'Sideboards fill up fast: candles, photo frames, remote controls, odds and ends… until nothing really stands out.\n\nLeave one clean spot, lean a painting against the wall, and the whole surface finds its centre again.\n\nA close-up of a wheat-straw painting of a parrot: pale gold, chestnut brown and ivory layered feather over feather. Up close you can see the handmade texture clearly; the dark ground makes the colours glow.\n\n🦜 Styling tips for a sideboard\n· One piece leaning against the wall: leave a hand’s width between the frame and the surface, and keep ornaments from blocking it.\n· Sideboard + lamp + a small vase: let the painting sit slightly above the lamp, with breathing room on both sides.\n· Edit your decor: two or three pieces in the same palette are enough — let the painting be the focal point.\n· Format: vertical works best above a sideboard; one piece or a pair, depending on the cabinet length.\n\n🦜 Pricing and custom orders\n① Comment sideboard + approximate length, or DM us;\n② We reply with available sizes; pricing by DM;\n③ For a different subject, size or a diptych, message us with the intended use. Artwork and lead time are confirmed by the studio.\n\nThe 4th slide is a Sideboard Styling Checklist — save it and compare before you style. Then DM us for sizes and pricing.',
    tags: ['#SideboardStyling', '#LivingRoomDecor', '#WarmMinimalHome', '#ModernChineseStyle', '#WheatStrawArt', '#HandmadeWallArt', '#HomeStyling', '#GOLDEN STALK'],
    images: ['images/xhs-parrot-1.jpg', 'images/xhs-parrot-2.jpg', 'images/xhs-parrot-3.jpg', 'images/xhs-parrot-4.jpg'],
    platform: '小红书',
  },
  'task-2042': {
    title: 'Moving or opening a business? Give a rooster for good fortune',
    body:
      'Choosing a housewarming or office-opening gift is the hard part — not whether to show up.\n\nA fruit basket is gone in two days; ornaments all look alike and take up space. A handmade piece that hangs on the wall stays in a new home or office for years.\n\nThis wheat-straw painting of a rooster stands on a dark ground, tail feathers fanned out one by one, with a deep red comb that catches the eye.\n\n🎁 Why it suits housewarmings and openings\n· A subject with character: birds carry an auspicious note, far more thoughtful than mass-produced ornaments.\n· Easy to place: entryway, living room, reception desk or office.\n· A traditional note: rooster sounds like auspicious in Chinese — an old folk saying, with no qualifications or benefits implied.\n\n🎁 Three things to ask before gifting\n① What style is their new home or office? (Dark grounds suit modern Chinese and warm wood interiors.)\n② Where will it hang, and how big is the wall? (This decides the size.)\n③ Do you need a gift card or gift box? Confirm in advance whether these can be arranged.\n\n📦 Bulk and custom orders\nFor office openings, annual events or client thank-you gifts, DM us with the occasion and quantity. Sizes, artwork, lead time and packaging are confirmed by the studio; we do not quote prices in comments.\n\nThe 4th slide is a Gifting Occasion Checklist — save it and run through it before you choose. For custom orders and pricing, check the pinned comment or DM us.',
    tags: ['#HousewarmingGift', '#OpeningGift', '#CorporateGifts', '#GiftsForBoss', '#HandmadeWallArt', '#WheatStrawArt', '#ModernChineseHome', '#GiftIdeas', '#GOLDEN STALK'],
    images: ['images/xhs-rooster-1.jpg', 'images/xhs-rooster-2.jpg', 'images/xhs-rooster-3.jpg', 'images/xhs-rooster-4.jpg'],
    platform: '小红书',
  },
  'task-2043': {
    title: 'Do not leave the entryway blank — hang a deer facing the door',
    body:
      'After moving in, the wall that most often stays empty is the one you face when you open the front door.\n\nThe shoe cabinet is in. The bench is in. And the wall is still bare. It is the first thing guests see.\n\nThis wheat-straw painting of a deer has exactly the quiet presence an entryway wall needs.\n\n🦌 From a distance\nA deer in pale gold and chestnut against a dark ground, antlers reaching upward — it lifts the whole wall.\n\n🦌 Up close\nEach shade of the coat is built from layers of straw, light and dark in turn. Beneath it, a grassy slope is pieced from straw blades fanning outward.\n\n🌿 A traditional note\nDeer sounds like prosperity in Chinese — an old good-luck wish. Hanging it at the entryway is about coming home to a good mood; nothing more is promised.\n\n📌 How to hang it\nThe wall facing the door works best with a single vertical piece and space around it. Do not crowd it with small items on the shoe cabinet. Measure the wall first if it is wide, then pick the size.\n\n📌 Pricing and custom orders\n① Comment entryway + approximate wall width, or DM us;\n② We reply with sizes and pricing; prices are not posted in comments;\n③ For other subjects, sizes or gifting, message us with the occasion. Artwork and lead time are confirmed by the studio.\n\nThe 4th slide is an Entryway Hanging Checklist — save it and check it against your wall before you DM us.',
    tags: ['#EntrywayDecor', '#ModernChineseHome', '#WheatStrawArt', '#HandmadeWallArt', '#WallArtDecor', '#WarmWoodInteriors', '#FrontEntry', '#GOLDEN STALK'],
    images: ['images/xhs-deer-1.jpg', 'images/xhs-deer-2.jpg', 'images/xhs-deer-3.jpg', 'images/xhs-deer-4.jpg'],
    platform: '小红书',
  },
  'task-2044': {
    title: 'A galloping horse for the entryway, right as you walk in',
    body:
      'What hangs on the entryway wall sets the mood of the whole home.\n\nMy vote: a galloping horse.\n\nThis horse is shown mid-leap in profile, mane and tail sweeping toward the edges of the frame. Pale straw builds the line of muscle and bone; dark brown straw is layered for the mane to show the direction of the wind. The four legs and the grassy slope beneath are cleanly finished.\n\nIn Chinese tradition the horse stands for ambition and momentum — at home in a study, entryway or office, and far more lasting than an ornament as a gift for someone starting a business or newly promoted.\n\nWould you hang it at the door, or across from your desk?',
    tags: ['#EntrywayWallArt', '#StudyDecor', '#WheatStrawArt', '#HandmadeWallArt', '#ModernChineseHome', '#GallopingHorse', '#GOLDEN STALK'],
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
/** Four ready-made posts; new tasks use them in rotation */
export const PRESET_POSTS: PresetPost[] = [
  {
    id: 'preset-parrot',
    name: 'Sideboard breathing room · Parrot wheat-straw painting · Xiaohongshu',
    audience: 'Homeowners who love warm wood and modern Chinese interiors',
    brief: 'Use sideboard styling as the angle to show the layers and handmade detail of the wheat-straw parrot',
    ...DRAFT_TEMPLATES['task-2041'],
  },
  {
    id: 'preset-rooster',
    name: 'Housewarming and opening gifts · Rooster wheat-straw painting · Xiaohongshu',
    audience: 'Individuals and companies looking for housewarming or opening gifts',
    brief: 'Around housewarming and opening occasions, highlight the rooster motif and its good-fortune note',
    ...DRAFT_TEMPLATES['task-2042'],
  },
  {
    id: 'preset-deer',
    name: 'Deer at the entryway · First impression · Xiaohongshu',
    audience: 'Homeowners who just moved in and still have a bare entryway wall',
    brief: 'Set at the wall facing the front door, share the wheat-straw deer up close and from a distance',
    ...DRAFT_TEMPLATES['task-2043'],
  },
  {
    id: 'preset-horse',
    name: 'Galloping horse entryway statement · Xiaohongshu',
    audience: 'Style-conscious users looking for study wall art',
    brief: 'Use the galloping horse to set the entryway tone, covering straw layering and the spirit of ambition',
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
  title: 'Wheat-Straw Art: Eastern Aesthetics from the Field',
  body:
    'Wheat-straw painting is one of China’s distinctive folk crafts.\n\nFrom selecting and preparing the straw to piecing it into a picture, every step is done by hand. Mountains, flowers and birds all carry the natural sheen and texture of the straw.\n\nDM us to learn more about the works.',
  tags: ['#WheatStrawArt', '#EasternAesthetics', '#Handmade'],
  images: ['images/peony-in-full-bloom.jpg', 'images/home-straw-macro.jpg', 'images/room-gallery.jpg'],
  platform: '小红书',
};

const initialTasks: AgentTask[] = [
  {
    id: 'task-2041',
    name: 'Sideboard breathing room · Parrot wheat-straw painting · Xiaohongshu',
    platform: '小红书',
    style: '默认',
    audience: 'Homeowners who love warm wood and modern Chinese interiors',
    brief: 'Use sideboard styling as the angle to show the layers and handmade detail of the wheat-straw parrot',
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
    name: 'Housewarming and opening gifts · Rooster wheat-straw painting · Xiaohongshu',
    platform: '小红书',
    style: '默认',
    audience: 'Individuals and companies looking for housewarming or opening gifts',
    brief: 'Around housewarming and opening occasions, highlight the rooster motif and its good-fortune note',
    status: 'queued',
    progress: 0,
    stages: pendingStages(),
    logs: [{ time: '09:40:02', text: '任务已创建，等待启动' }],
    createdAt: '今天 09:40',
    presetId: 'preset-rooster',
  },
  {
    id: 'task-2043',
    name: 'Deer at the entryway · First impression · Xiaohongshu',
    platform: '小红书',
    style: '默认',
    audience: 'Homeowners who just moved in and still have a bare entryway wall',
    brief: 'Set at the wall facing the front door, share the wheat-straw deer up close and from a distance',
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
    name: 'Galloping horse entryway statement · Xiaohongshu',
    platform: '小红书',
    style: '默认',
    audience: 'Style-conscious users looking for study wall art',
    brief: 'Use the galloping horse to set the entryway tone, covering straw layering and the spirit of ambition',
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
    title: 'That empty wall finally came alive with a wheat-straw painting',
    body:
      'After the renovation, the wall behind the sofa was the hardest part. Nothing we hung felt right — until we switched to a wheat-straw painting, Crane.\n\nWhen sunlight comes in, the straw texture catches the light quietly. Understated and easy to live with.',
    tags: ['#HomeStyling', '#WheatStrawArt', '#SofaWall'],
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
    title: 'Wheat-straw art: all 8 steps',
    body:
      'From choosing straw to framing, a wheat-straw painting goes through many steps. We photographed every one of them — a good read if you want to learn how it is made.',
    tags: ['#IntangibleHeritage', '#WheatStrawCraft'],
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
    title: 'New piece Persimmon Wishes is live | Hang it at home for good luck',
    body:
      'Our new piece Persimmon Wishes is now available. In Chinese, persimmon sounds like everything, a wish that all goes well. Hand-cut wheat straw in warm golden tones — a natural fit for autumn and winter homes.',
    tags: ['#PersimmonWishes', '#ModernChineseStyle', '#HandmadeHeritage'],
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
