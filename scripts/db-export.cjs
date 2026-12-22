#!/usr/bin/env node
/* 导出本地 Postgres 的表结构 + 数据为可在云数据库执行的 SQL */
const fs = require('fs');
const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local') });
const postgres = require('postgres');

const outFile = process.argv[2] || path.join(__dirname, '..', 'logs', 'golden-stalk-db-dump.sql');

function cleanUrl(raw) {
  const u = new URL(raw);
  u.searchParams.delete('schema');
  return u.toString();
}

const qi = (name) => '"' + String(name).replace(/"/g, '""') + '"';

(async () => {
  const sql = postgres(cleanUrl(process.env.SUDA_DATABASE_URL), { max: 1 });
  const parts = [];
  parts.push('-- Golden Stalk database dump generated ' + new Date().toISOString());
  parts.push('SET client_encoding = \'UTF8\';');
  parts.push('SET standard_conforming_strings = on;');
  parts.push('DO $$ BEGIN CREATE TYPE public.user_profile AS (user_id character varying); EXCEPTION WHEN duplicate_object THEN NULL; END $$;');

  const cols = await sql`
    select c.relname as tbl, a.attname as col, format_type(a.atttypid, a.atttypmod) as typ,
           a.attnotnull as notnull, pg_get_expr(d.adbin, d.adrelid) as def
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    join pg_attribute a on a.attrelid = c.oid
    left join pg_attrdef d on d.adrelid = c.oid and d.adnum = a.attnum
    where n.nspname = 'public' and c.relkind = 'r' and a.attnum > 0 and not a.attisdropped
    order by c.relname, a.attnum`;
  const tables = [...new Set(cols.map((r) => r.tbl))];

  for (const t of tables) {
    const tcols = cols.filter((r) => r.tbl === t);
    const defs = tcols.map((c) => {
      let d = qi(c.col) + ' ' + c.typ;
      if (c.def) d += ' DEFAULT ' + c.def;
      if (c.notnull) d += ' NOT NULL';
      return '  ' + d;
    });
    parts.push('CREATE TABLE public.' + qi(t) + ' (\n' + defs.join(',\n') + '\n);');
  }

  const cons = await sql`
    select c.relname as tbl, con.conname, con.contype, pg_get_constraintdef(con.oid) as def
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and con.contype in ('p','u','c')
    order by c.relname, con.contype, con.conname`;
  for (const con of cons) {
    parts.push('ALTER TABLE public.' + qi(con.tbl) + ' ADD CONSTRAINT ' + qi(con.conname) + ' ' + con.def + ';');
  }

  for (const t of tables) {
    const tcols = cols.filter((r) => r.tbl === t).map((c) => c.col);
    const selectList = tcols.map((col, i) => 'quote_nullable(' + qi(col) + ') as c' + i).join(', ');
    const rows = await sql.unsafe('SELECT ' + selectList + ' FROM public.' + qi(t));
    const colList = tcols.map(qi).join(', ');
    for (let i = 0; i < rows.length; i += 50) {
      const batch = rows.slice(i, i + 50).map((row) => '(' + tcols.map((_, j) => row['c' + j]).join(', ') + ')');
      parts.push('INSERT INTO public.' + qi(t) + ' (' + colList + ') VALUES\n' + batch.join(',\n') + ';');
    }
  }

  const fks = await sql`
    select c.relname as tbl, con.conname, pg_get_constraintdef(con.oid) as def
    from pg_constraint con
    join pg_class c on c.oid = con.conrelid
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r' and con.contype = 'f'
    order by c.relname, con.conname`;
  for (const fk of fks) {
    parts.push('ALTER TABLE public.' + qi(fk.tbl) + ' ADD CONSTRAINT ' + qi(fk.conname) + ' ' + fk.def + ';');
  }

  const idxRows = await sql`
    select tablename, indexname, indexdef from pg_indexes where schemaname = 'public' order by tablename, indexname`;
  const conIdx = await sql`
    select conindid::regclass::text as name from pg_constraint
    where conindid <> 0 and connamespace = 'public'::regnamespace`;
  const skip = new Set(conIdx.map((r) => r.name.replace(/^public\./, '')));
  for (const idx of idxRows) {
    if (skip.has(idx.indexname)) continue;
    parts.push(idx.indexdef + ';');
  }

  parts.push('-- End of dump');
  fs.writeFileSync(outFile, parts.join('\n') + '\n');
  console.log('Wrote ' + outFile + ' (' + (fs.statSync(outFile).size / 1024).toFixed(0) + ' KB), tables: ' + tables.join(', '));
  await sql.end();
})().catch((err) => { console.error(err); process.exit(1); });
