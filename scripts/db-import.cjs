#!/usr/bin/env node
/* 把导出的 SQL 导入到云数据库：CLOUD_DATABASE_URL=postgres://... node scripts/db-import.cjs [dump.sql] */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.cloud.local') });
const postgres = require('postgres');

const dumpFile = process.argv[2] || path.join(__dirname, '..', 'logs', 'golden-stalk-db-dump.sql');
const rawUrl = process.env.CLOUD_DATABASE_URL || process.env.SUDA_DATABASE_URL;
if (!rawUrl) {
  console.error('缺少 CLOUD_DATABASE_URL（可写在 .env.cloud.local 或命令行前）');
  process.exit(1);
}
if (!fs.existsSync(dumpFile)) {
  console.error('找不到 SQL 文件：' + dumpFile);
  process.exit(1);
}

const u = new URL(rawUrl);
u.searchParams.delete('schema');
u.searchParams.delete('channel_binding');
const sql = postgres(u.toString(), { max: 1 });

(async () => {
  const content = fs.readFileSync(dumpFile, 'utf8');
  await sql.unsafe(content);
  const tables = await sql`select table_name from information_schema.tables where table_schema = 'public' and table_type = 'BASE TABLE' order by 1`;
  console.log('导入完成，表数量：' + tables.length + '：' + tables.map((r) => r.table_name).join(', '));
  await sql.end();
})().catch((err) => { console.error('导入失败：', err.message || err); process.exit(1); });
