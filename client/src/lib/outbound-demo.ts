export type OutboundStageKey = 'discover' | 'profile' | 'create' | 'reach' | 'review';

export interface OutboundStageMeta {
  key: OutboundStageKey;
  label: string;
  hint: string;
  accent: string;
}

export const OUTBOUND_STAGES: OutboundStageMeta[] = [
  {
    key: 'discover',
    label: '线索挖掘与筛选',
    hint: '按产品画像抓取画廊、软装商、礼品商、家居博主，过滤无效与重复线索并打标入库',
    accent: '#8c422c',
  },
  {
    key: 'profile',
    label: '客户画像研判',
    hint: '读取线索主页与历史内容，评估品类、预算倾向与适配度，输出渠道与话术策略',
    accent: '#a85a26',
  },
  {
    key: 'create',
    label: '个性化内容生成',
    hint: '按客户类型生成差异化私信 / 开发信，附独立站链接与定制案例，避免模板化群发',
    accent: '#c08a3e',
  },
  {
    key: 'reach',
    label: '定向触达 + 回执跟踪',
    hint: '按计划定时发送私信与邮件，记录发送、已读、回复状态并回写任务看板',
    accent: '#8a7a4e',
  },
  {
    key: 'review',
    label: '分级流转与人工终审',
    hint: '高意向转客服、无回应进跟进序列、高价值线索推送人工复核后继续跟进',
    accent: '#6f7a52',
  },
];

export interface OutboundStepLog {
  time: string;
  text: string;
}

export type OutboundStageLogs = Record<OutboundStageKey, OutboundStepLog[]>;

export const OUTBOUND_THRESHOLDS: Record<OutboundStageKey, number[]> = {
  discover: [2, 7, 14, 20],
  profile: [20, 27, 34, 40],
  create: [40, 47, 54, 60],
  reach: [60, 67, 74, 80],
  review: [80, 87, 94, 100],
};

export const emptyOutboundLogs = (): OutboundStageLogs => ({
  discover: [],
  profile: [],
  create: [],
  reach: [],
  review: [],
});

export interface OutboundMetrics {
  leads: number;
  duplicates: number;
  valid: number;
  highFit: number;
  directMessages: number;
  emails: number;
  sent: number;
  read: number;
  replies: number;
  highIntent: number;
  noReply: number;
  manualReview: number;
}

export interface OutboundRunPlan {
  metrics: OutboundMetrics;
  texts: Record<OutboundStageKey, string[]>;
}

const rand = (min: number, max: number): number =>
  Math.floor(Math.random() * (max - min + 1)) + min;

export const nowClock = (): string =>
  new Date().toLocaleTimeString('zh-CN', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });

export const buildOutboundPlan = (): OutboundRunPlan => {
  const leads = rand(180, 320);
  const duplicates = rand(40, 90);
  const valid = leads - duplicates;
  const highFit = rand(28, 52);
  const directMessages = rand(60, 120);
  const emails = rand(28, 60);
  const sent = directMessages + emails;
  const read = Math.round(sent * (rand(45, 72) / 100));
  const replies = rand(9, 22);
  const highIntent = rand(4, 10);
  const manualReview = rand(2, 6);
  const noReply = rand(12, 28);

  return {
    metrics: {
      leads,
      duplicates,
      valid,
      highFit,
      directMessages,
      emails,
      sent,
      read,
      replies,
      highIntent,
      noReply,
      manualReview,
    },
    texts: {
      discover: [
        '加载产品画像：麦秆画 / 非遗装饰 / 定制画',
        `抓取线索 ${leads} 条`,
        `过滤无效 / 重复 ${duplicates} 条`,
        `打标入库 ${valid} 条`,
      ],
      profile: [
        '读取线索主页与历史内容',
        `评估适配度 ≥ 80 分 ${highFit} 条`,
        '输出渠道与话术策略',
        '生成客户评估报告',
      ],
      create: [
        '按客户类型拆分客户群',
        `生成个性化私信 ${directMessages} 条`,
        `生成开发信 ${emails} 封`,
        '附加独立站链接与定制案例',
      ],
      reach: [
        '按计划发送私信与邮件',
        `送达 ${sent} 条`,
        `已读 ${read} 条`,
        `收到回复 ${replies} 条`,
      ],
      review: [
        `高意向流转客服 ${highIntent} 条`,
        `无回应进入跟进序列 ${noReply} 条`,
        `高价值线索推送人工复核 ${manualReview} 条`,
        '人工确认后继续跟进',
      ],
    },
  };
};

export const appendOutboundLogs = (
  plan: OutboundRunPlan,
  current: OutboundStageLogs,
  from: number,
  to: number,
): OutboundStageLogs => {
  const next: OutboundStageLogs = {
    discover: [...current.discover],
    profile: [...current.profile],
    create: [...current.create],
    reach: [...current.reach],
    review: [...current.review],
  };
  OUTBOUND_STAGES.forEach((stage) => {
    const thresholds = OUTBOUND_THRESHOLDS[stage.key];
    const texts = plan.texts[stage.key];
    for (let index = 0; index < thresholds.length; index += 1) {
      const threshold = thresholds[index];
      if (from < threshold && to >= threshold && next[stage.key].length <= index) {
        next[stage.key].push({ time: nowClock(), text: texts[index] });
      }
    }
  });
  return next;
};

export type OutboundLeadCategory = '画廊' | '软装公司' | '礼品商' | '家居博主';
export type OutboundLeadStatus = '待触达' | '已触达' | '已回复' | '跟进中' | '人工复核';

export interface OutboundLead {
  id: string;
  name: string;
  category: OutboundLeadCategory;
  platform: string;
  region: string;
  fit: number;
  status: OutboundLeadStatus;
  note: string;
  time: string;
}

export const OUTBOUND_LEADS: OutboundLead[] = [
  {
    id: 'lead-01',
    name: '素间画廊',
    category: '画廊',
    platform: '小红书',
    region: '上海',
    fit: 92,
    status: '已回复',
    note: '询问定制周期与批量报价',
    time: '17:18',
  },
  {
    id: 'lead-02',
    name: '木言软装设计',
    category: '软装公司',
    platform: '邮件',
    region: '杭州',
    fit: 88,
    status: '已触达',
    note: '已发送开发信与案例，等待回复',
    time: '17:16',
  },
  {
    id: 'lead-03',
    name: '礼遇东方礼品',
    category: '礼品商',
    platform: '邮件',
    region: '深圳',
    fit: 85,
    status: '人工复核',
    note: '企业年会礼 60 幅意向，待人工确认',
    time: '17:12',
  },
  {
    id: 'lead-04',
    name: '阿木的东方家',
    category: '家居博主',
    platform: '小红书',
    region: '成都',
    fit: 79,
    status: '已回复',
    note: '可合作场景图拍摄与种草',
    time: '17:09',
  },
  {
    id: 'lead-05',
    name: '拾光家居馆',
    category: '软装公司',
    platform: '抖音',
    region: '南京',
    fit: 74,
    status: '跟进中',
    note: '已进入定时跟进序列，3 天后轻触达',
    time: '17:06',
  },
  {
    id: 'lead-06',
    name: '见山画廊',
    category: '画廊',
    platform: '小红书',
    region: '北京',
    fit: 71,
    status: '已触达',
    note: '私信已读未回',
    time: '17:02',
  },
  {
    id: 'lead-07',
    name: '尚品礼业',
    category: '礼品商',
    platform: '邮件',
    region: '广州',
    fit: 68,
    status: '待触达',
    note: '匹配企业礼品清单，待发送',
    time: '--:--',
  },
  {
    id: 'lead-08',
    name: '小野的家居日记',
    category: '家居博主',
    platform: '抖音',
    region: '武汉',
    fit: 66,
    status: '已触达',
    note: '私信已发送，等待查看',
    time: '16:58',
  },
  {
    id: 'lead-09',
    name: '云栖软装',
    category: '软装公司',
    platform: '小红书',
    region: '苏州',
    fit: 63,
    status: '待触达',
    note: '已打标「新中式 / 别墅项目」',
    time: '--:--',
  },
  {
    id: 'lead-10',
    name: '雅集画廊',
    category: '画廊',
    platform: '邮件',
    region: '西安',
    fit: 58,
    status: '跟进中',
    note: '已发送作品集，安排二次跟进',
    time: '16:50',
  },
];
