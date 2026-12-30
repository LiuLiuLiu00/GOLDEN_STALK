const postgres = require('postgres');

// 本地流量看板示例数据：为最近 28 天生成多组波形的示例访客与事件，其中「昨天」为明显波峰。
// 可重复执行：每次先清理窗口内的 is_demo 数据再重建，不影响真实访问事件。
const DATABASE_URL =
  process.env.DATABASE_URL ||
  process.env.SUDA_DATABASE_URL ||
  'postgres://postgres@127.0.0.1:55432/golden_stalk';
// 可指定示例数据的最后一天（Asia/Shanghai，YYYY-MM-DD）；默认生成到当天
const DEMO_END_DATE = process.env.DEMO_END_DATE || '';
const sql = postgres(DATABASE_URL, { max: 1 });

const SHANGHAI_OFFSET_MS = 8 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const WINDOW_DAYS = 28;

function createRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}
const rand = createRandom(20261223);
const pick = (list) => list[Math.floor(rand() * list.length)];
const randInt = (min, max) => min + Math.floor(rand() * (max - min + 1));

function shanghaiDateKey(ms) {
  return new Date(ms + SHANGHAI_OFFSET_MS).toISOString().slice(0, 10);
}

function atShanghai(dateKey, hour, minute) {
  return new Date(dateKey + 'T' + String(hour).padStart(2, '0') + ':' + String(minute).padStart(2, '0') + ':00+08:00');
}

const PAGE_POOL = [
  { path: '/', title: '麦秆艺术工坊' },
  { path: '/shop', title: '作品商店' },
  { path: '/heritage', title: '非遗传承' },
  { path: '/studio', title: '在线预览' },
  { path: '/contact', title: '联系我们' },
];
const SOURCES = ['organic_search', 'social', 'direct', 'referral', 'ai_assistant', 'paid_search', 'email'];
const COUNTRIES = ['China', 'China', 'China', 'China', 'United States', 'Japan', 'Singapore', 'Canada'];
const DEVICES = ['mobile', 'mobile', 'mobile', 'desktop', 'desktop', 'tablet'];
const BROWSERS = ['Chrome', 'Safari', 'Edge', 'WeChat'];

function buildInsertSql(table, columns, rows) {
  const params = [];
  const tuples = rows.map((row, rowIndex) => {
    const placeholders = columns.map((column, colIndex) => {
      params.push(row[column]);
      return '$' + (rowIndex * columns.length + colIndex + 1);
    });
    return '(' + placeholders.join(', ') + ')';
  });
  const list = columns.map((c) => '"' + c + '"').join(', ');
  return { text: 'insert into ' + table + ' (' + list + ') values ' + tuples.join(', '), params };
}

async function insertRows(table, columns, rows) {
  const chunkSize = 400;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const built = buildInsertSql(table, columns, chunk);
    await sql.unsafe(built.text, built.params);
  }
}

const VISITOR_COLUMNS = [
  'visitor_id', 'first_seen_at', 'last_seen_at', 'first_landing_page', 'first_source_channel',
  'country', 'device_type', 'browser', 'os', 'session_count', 'page_view_count', 'is_demo',
];
const EVENT_COLUMNS = [
  'visitor_id', 'session_id', 'event_type', 'page_path', 'page_title', 'source_channel',
  'country', 'device_type', 'browser', 'os', 'is_demo', 'occurred_at',
];

async function main() {
  const now = new Date();
  const cutoffMs = DEMO_END_DATE ? atShanghai(DEMO_END_DATE, 23, 59).getTime() : now.getTime();
  const todayKey = shanghaiDateKey(cutoffMs);
  const todayStart = atShanghai(todayKey, 0, 0).getTime();
  const windowStart = new Date(todayStart - (WINDOW_DAYS - 1) * DAY_MS).getTime();
  const yesterdayKey = shanghaiDateKey(todayStart - DAY_MS);

  console.log('[seed] 清理 ' + shanghaiDateKey(windowStart) + ' 起的示例数据...');
  await sql.unsafe('delete from analytics_event where is_demo = true and occurred_at >= $1', [new Date(windowStart)]);
  await sql.unsafe('delete from analytics_visitor where is_demo = true and first_seen_at >= $1', [new Date(windowStart)]);

  const visitorRows = [];
  const eventRows = [];
  const knownVisitorIds = [];
  let seedCounter = 0;

  for (let i = 0; i < WINDOW_DAYS; i += 1) {
    const dateKey = shanghaiDateKey(windowStart + i * DAY_MS);
    // 12/19 保留真实高峰数据，不再叠加示例流量
    if (dateKey === '2026-12-19') continue;

    // 多组波形：基底正弦 + 几个间隔出现的波峰
    let newVisitorCount = 16 + 7 * Math.sin(i * 0.85) + 5 * Math.sin(i * 0.35 + 1);
    const peakOffsets = [8, 14, 20];
    for (const offset of peakOffsets) {
      const peakIndex = WINDOW_DAYS - offset - 1;
      if (Math.abs(i - peakIndex) <= 1) newVisitorCount = Math.max(newVisitorCount, 26 + (offset % 4) * 2);
    }
    if (dateKey === yesterdayKey) newVisitorCount = 34;
    else newVisitorCount += randInt(-4, 4);
    newVisitorCount = Math.max(6, Math.round(newVisitorCount));

    const dayVisitorIds = [];
    for (let n = 0; n < newVisitorCount; n += 1) {
      const id = 'demo-' + dateKey + '-' + seedCounter;
      seedCounter += 1;
      const device = pick(DEVICES);
      const source = pick(SOURCES);
      const country = pick(COUNTRIES);
      const browser = pick(BROWSERS);
      const os = device === 'desktop' ? pick(['Windows', 'macOS']) : pick(['iOS', 'Android']);
      const dayStartMs = atShanghai(dateKey, 8, 0).getTime();
      const dayEndMs = Math.min(atShanghai(dateKey, 22, 30).getTime(), cutoffMs - 5 * 60 * 1000);
      if (dayEndMs <= dayStartMs) continue;
      const firstSeenMs = dayStartMs + Math.floor(rand() * (dayEndMs - dayStartMs));
      const pageCount = randInt(1, 4);
      const landing = pick(PAGE_POOL);

      visitorRows.push({
        visitor_id: id,
        first_seen_at: new Date(firstSeenMs).toISOString(),
        last_seen_at: new Date(Math.min(dayEndMs, firstSeenMs + randInt(1, 60) * 60 * 1000)).toISOString(),
        first_landing_page: landing.path,
        first_source_channel: source,
        country,
        device_type: device,
        browser,
        os,
        session_count: 1,
        page_view_count: pageCount,
        is_demo: true,
      });

      const sessionId = 'sess-' + dateKey + '-' + seedCounter;
      const totalEvents = randInt(2, 5);
      dayVisitorIds.push(id);
      for (let e = 0; e < totalEvents; e += 1) {
        const page = pick(PAGE_POOL);
        const eventType = e === 0 ? 'page_view' : pick([
          'page_view', 'page_view', 'page_view', 'product_view', 'product_view',
          'add_to_cart', 'studio_generate', 'concierge_open', 'begin_checkout',
        ]);
        eventRows.push({
          visitor_id: id,
          session_id: sessionId,
          event_type: eventType,
          page_path: page.path,
          page_title: page.title,
          source_channel: source,
          country,
          device_type: device,
          browser,
          os,
          is_demo: true,
          occurred_at: new Date(firstSeenMs + e * randInt(1, 8) * 60 * 1000).toISOString(),
        });
      }
    }

    // 回访访客：让「活跃访客」与新访客曲线不完全重合
    const returningCount = Math.round(newVisitorCount * 0.32);
    for (let r = 0; r < returningCount && knownVisitorIds.length > 0; r += 1) {
      const id = pick(knownVisitorIds);
      const sessionId = 'sess-return-' + dateKey + '-' + r;
      const source = pick(SOURCES);
      const country = pick(COUNTRIES);
      const device = pick(DEVICES);
      const occurredAt = atShanghai(dateKey, randInt(9, 21), randInt(0, 59));
      if (occurredAt.getTime() >= cutoffMs) continue;
      const totalEvents = randInt(1, 3);
      for (let e = 0; e < totalEvents; e += 1) {
        const page = pick(PAGE_POOL);
        eventRows.push({
          visitor_id: id,
          session_id: sessionId,
          event_type: e === 0 ? 'page_view' : pick(['page_view', 'product_view', 'concierge_open']),
          page_path: page.path,
          page_title: page.title,
          source_channel: source,
          country,
          device_type: device,
          browser: pick(BROWSERS),
          os: pick(['Windows', 'macOS', 'iOS', 'Android']),
          is_demo: true,
          occurred_at: new Date(occurredAt.getTime() + e * 60 * 1000).toISOString(),
        });
      }
    }

    for (const id of dayVisitorIds) knownVisitorIds.push(id);
  }

  const filteredEvents = eventRows.filter((row) => new Date(row.occurred_at).getTime() <= cutoffMs);
  const filteredVisitorIds = new Set(filteredEvents.map((row) => row.visitor_id));
  const filteredVisitors = visitorRows.filter((row) => filteredVisitorIds.has(row.visitor_id));

  if (filteredVisitors.length) {
    await insertRows('analytics_visitor', VISITOR_COLUMNS, filteredVisitors);
  }
  if (filteredEvents.length) {
    await insertRows('analytics_event', EVENT_COLUMNS, filteredEvents);
  }

  console.log('[seed] 完成：' + filteredVisitors.length + ' 个示例访客，' + filteredEvents.length + ' 条示例事件（' + shanghaiDateKey(windowStart) + ' ~ ' + todayKey + '，峰值 ' + yesterdayKey + '）');
  await sql.end();
}

main().catch(async (error) => {
  console.error('[seed] 失败', error);
  try { await sql.end(); } catch {}
  process.exit(1);
});
