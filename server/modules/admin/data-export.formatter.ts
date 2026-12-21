import { DATA_INSERT_ORDER, type ExportTableDefinition } from './data-export.constants';

export interface ExportColumnMeta {
  name: string;
  sqlType: string;
  udtName: string;
  notNull: boolean;
  defaultValue: string | null;
  comment: string | null;
}

export interface ExportConstraintMeta {
  name: string;
  type: string;
  definition: string;
}

export interface ExportIndexMeta {
  name: string;
  definition: string;
  backingConstraint: boolean;
}

export interface ExportPolicyMeta {
  name: string;
  permissive: string;
  roles: string[];
  command: string;
  usingExpr: string | null;
  checkExpr: string | null;
}

export interface ExportedTableData {
  definition: ExportTableDefinition;
  columns: ExportColumnMeta[];
  constraints: ExportConstraintMeta[];
  indexes: ExportIndexMeta[];
  policies: ExportPolicyMeta[];
  rows: Record<string, unknown>[];
  sizeBytes: number;
}

const NUMERIC_TYPES = new Set([
  'int2',
  'int4',
  'int8',
  'float4',
  'float8',
  'numeric',
  'money',
]);
const INSERT_CHUNK_SIZE = 100;
const SHANGHAI_TIMEZONE = 'Asia/Shanghai';

const TYPE_PRELUDE_SQL = `DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_type t
    JOIN pg_namespace n ON n.oid = t.typnamespace
    WHERE t.typname = 'user_profile'
      AND n.nspname = current_schema()
  ) THEN
    CREATE TYPE user_profile AS (user_id character varying);
  END IF;
END
$$;`;

export function quoteIdent(identifier: string): string {
  return `"${identifier.replace(/"/g, '""')}"`;
}

function quoteLiteral(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

function normalizeWhitespace(value: string): string {
  return value.replace(/\s+/g, ' ').trim();
}

function formatRole(role: string): string {
  return role === 'public' ? 'PUBLIC' : quoteIdent(role);
}

export function formatSqlLiteral(value: unknown, column: ExportColumnMeta): string {
  if (value === null || value === undefined) return 'NULL';

  if (column.udtName === 'user_profile') {
    const scalar = typeof value === 'string' ? value : String(value);
    return scalar ? `ROW(${quoteLiteral(scalar)})::user_profile` : 'NULL';
  }

  if (column.udtName === 'bool') {
    if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
    return value === 't' || value === 'true' || value === 1 || value === '1' ? 'TRUE' : 'FALSE';
  }

  if (NUMERIC_TYPES.has(column.udtName)) {
    return String(value);
  }

  if (column.udtName === 'json' || column.udtName === 'jsonb') {
    const text = typeof value === 'string' ? value : JSON.stringify(value);
    return `${quoteLiteral(text ?? 'null')}::${column.udtName}`;
  }

  if (value instanceof Date) return quoteLiteral(value.toISOString());
  if (typeof value === 'boolean') return value ? 'TRUE' : 'FALSE';
  if (typeof value === 'number') return String(value);
  if (typeof value === 'object') {
    return `${quoteLiteral(JSON.stringify(value) ?? 'null')}::jsonb`;
  }
  return quoteLiteral(String(value));
}

function csvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  let text: string;
  if (value instanceof Date) text = value.toISOString();
  else if (typeof value === 'object') text = JSON.stringify(value) ?? '';
  else text = String(value);
  if (/[",\r\n]/.test(text)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

export function buildCsv(table: ExportedTableData): string {
  const header = table.columns.map((column: ExportColumnMeta) => csvCell(column.name)).join(',');
  const rows = table.rows.map((row: Record<string, unknown>) =>
    table.columns.map((column: ExportColumnMeta) => csvCell(row[column.name])).join(','),
  );
  return `${[header, ...rows].join('\r\n')}\r\n`;
}

function sanitizeIndexDefinition(definition: string, schemaName: string): string {
  const quotedMarker = ` ON ${quoteIdent(schemaName)}.`;
  const bareMarker = ` ON ${schemaName}.`;
  if (definition.includes(quotedMarker)) {
    return definition.replace(quotedMarker, ' ON ');
  }
  if (definition.includes(bareMarker)) {
    return definition.replace(bareMarker, ' ON ');
  }
  return definition;
}

function buildCreateTableStatement(table: ExportedTableData): string {
  const columnLines = table.columns.map((column: ExportColumnMeta) => {
    let line = `  ${quoteIdent(column.name)} ${column.sqlType}`;
    if (column.defaultValue !== null && column.defaultValue.trim() !== '') {
      line += ` DEFAULT ${normalizeWhitespace(column.defaultValue)}`;
    }
    if (column.notNull) line += ' NOT NULL';
    return line;
  });
  return `CREATE TABLE ${quoteIdent(table.definition.tableName)} (\n${columnLines.join(',\n')}\n);`;
}

function buildIndexStatement(index: ExportIndexMeta, schemaName: string): string {
  return sanitizeIndexDefinition(index.definition, schemaName).replace(/;?$/, ';');
}

function buildCommentStatements(table: ExportedTableData): string[] {
  const statements: string[] = [];
  for (const column of table.columns) {
    if (column.comment === null || column.comment === '') continue;
    statements.push(
      `COMMENT ON COLUMN ${quoteIdent(table.definition.tableName)}.${quoteIdent(column.name)} IS ${quoteLiteral(column.comment)};`,
    );
  }
  return statements;
}

export function buildInsertStatements(table: ExportedTableData): string[] {
  if (table.rows.length === 0) {
    return [`-- ${table.definition.tableName}: 0 rows`];
  }
  const columnList = table.columns.map((column: ExportColumnMeta) => quoteIdent(column.name)).join(', ');
  const statements: string[] = [];
  for (let index = 0; index < table.rows.length; index += INSERT_CHUNK_SIZE) {
    const batch = table.rows.slice(index, index + INSERT_CHUNK_SIZE);
    const values = batch
      .map((row: Record<string, unknown>) => {
        const literals = table.columns.map((column: ExportColumnMeta) =>
          formatSqlLiteral(row[column.name], column),
        );
        return `  (${literals.join(', ')})`;
      })
      .join(',\n');
    statements.push(
      `INSERT INTO ${quoteIdent(table.definition.tableName)} (${columnList}) VALUES\n${values};`,
    );
  }
  return statements;
}

export function buildRlsPoliciesSql(tables: ExportedTableData[]): string {
  const lines: string[] = [
    '-- 可选文件：行级权限策略（由源数据库 pg_policies 导出）',
    '-- 角色名包含源应用的工作区后缀；仅在具备相同角色的平台数据库中恢复时参考执行。',
    '-- 本地通用 PostgreSQL 恢复不需要执行本文件。',
  ];

  for (const table of tables) {
    if (table.policies.length === 0) continue;
    const tableName = quoteIdent(table.definition.tableName);
    lines.push(`ALTER TABLE ${tableName} ENABLE ROW LEVEL SECURITY;`);
    for (const policy of table.policies) {
      let statement = `CREATE POLICY ${quoteIdent(policy.name)} ON ${tableName} AS ${policy.permissive} FOR ${policy.command}`;
      if (policy.roles.length > 0) {
        statement += ` TO ${policy.roles.map(formatRole).join(', ')}`;
      }
      if (policy.usingExpr !== null && policy.usingExpr !== '') {
        statement += ` USING (${policy.usingExpr})`;
      }
      if (policy.checkExpr !== null && policy.checkExpr !== '') {
        statement += ` WITH CHECK (${policy.checkExpr})`;
      }
      lines.push(`${statement};`);
    }
  }

  return lines.join('\n\n');
}

export function formatShanghaiDateTime(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHANGHAI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.year}-${map.month}-${map.day} ${map.hour}:${map.minute}:${map.second}`;
}

export function formatShanghaiFileStamp(date: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHANGHAI_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') map[part.type] = part.value;
  }
  return `${map.year}${map.month}${map.day}-${map.hour}${map.minute}${map.second}`;
}

export function buildArchiveFileName(date: Date): string {
  return `golden-stalk-backup-${formatShanghaiFileStamp(date)}.zip`;
}

function buildManifest(
  tables: ExportedTableData[],
  generatedAt: Date,
): Record<string, unknown> {
  const totalRows = tables.reduce((sum, table) => sum + table.rows.length, 0);
  const totalSizeBytes = tables.reduce((sum, table) => sum + table.sizeBytes, 0);
  return {
    format: 'golden-stalk-backup',
    formatVersion: 1,
    app: 'Golden Stalk',
    exportedAt: generatedAt.toISOString(),
    exportedAtShanghai: formatShanghaiDateTime(generatedAt),
    totalTables: tables.length,
    totalRows,
    totalSizeBytes,
    tables: tables.map((table) => ({
      tableName: table.definition.tableName,
      label: table.definition.label,
      description: table.definition.description,
      rowCount: table.rows.length,
      columnCount: table.columns.length,
      sizeBytes: table.sizeBytes,
      csvFile: `csv/${table.definition.tableName}.csv`,
      columns: table.columns.map((column) => column.name),
    })),
    files: [
      'restore.sql',
      'schema.sql',
      'data.sql',
      'manifest.json',
      'README.txt',
      'rls_policies.sql',
      ...tables.map((table) => `csv/${table.definition.tableName}.csv`),
    ],
    restore: {
      localCommand: 'psql -d <database_name> -f restore.sql',
      separateCommands: [
        'psql -d <database_name> -f schema.sql',
        'psql -d <database_name> -f data.sql',
      ],
    },
  };
}

function buildReadme(tables: ExportedTableData[], generatedAt: Date): string {
  const totalRows = tables.reduce((sum, table) => sum + table.rows.length, 0);
  const tableLines = tables
    .map(
      (table) =>
        `- ${table.definition.tableName}（${table.definition.label}）：${table.rows.length} 行，${table.columns.length} 列`,
    )
    .join('\n');

  return [
    'Golden Stalk 数据库备份',
    `导出时间：${formatShanghaiDateTime(generatedAt)}（Asia/Shanghai）`,
    `表数量：${tables.length} 张`,
    `数据行合计：${totalRows} 行`,
    '',
    '一、压缩包内容',
    '- restore.sql：库结构 + 全量数据 + 外键约束，推荐一次执行恢复',
    '- schema.sql：仅库结构（表、列、约束、索引、注释）',
    '- data.sql：仅全量数据 INSERT（按外键依赖排序）',
    '- csv/<table>.csv：每张表的 UTF-8 CSV 文件',
    '- manifest.json：表清单、列名、行数与文件清单',
    '- rls_policies.sql：源平台行级权限策略（可选，本地恢复无需执行）',
    '- README.txt：本说明文件',
    '',
    '二、本地恢复（PostgreSQL 13 及以上）',
    '1. 创建空数据库：createdb golden_stalk_restore',
    '2. 一次恢复全部结构与数据：psql -d golden_stalk_restore -f restore.sql',
    '3. 或分步恢复：先执行 schema.sql，再执行 data.sql',
    '',
    '三、表清单与行数',
    tableLines,
    '',
    '四、注意事项',
    '- restore.sql 面向空库恢复；目标库已有同名表时会报错。',
    '- rls_policies.sql 引用源平台角色（含工作区后缀），仅在原平台恢复时参考执行。',
    '- admin_user 含管理员密码哈希，admin_session 含会话令牌哈希，请妥善保管备份文件。',
    '',
  ].join('\n');
}

export function buildBackupTextFiles(
  tables: ExportedTableData[],
  schemaName: string,
  generatedAt: Date,
): Record<string, string> {
  const tableByName = new Map<string, ExportedTableData>();
  for (const table of tables) tableByName.set(table.definition.tableName, table);
  const orderedTables = DATA_INSERT_ORDER.map((name) => tableByName.get(name)).filter(
    (table): table is ExportedTableData => table !== undefined,
  );
  for (const table of tables) {
    if (!DATA_INSERT_ORDER.includes(table.definition.tableName)) orderedTables.push(table);
  }

  const tableStatements = tables.map((table) => buildCreateTableStatement(table));
  const constraints: string[] = [];
  const foreignKeys: string[] = [];
  const indexes: string[] = [];
  const comments: string[] = [];

  for (const table of tables) {
    const tableName = table.definition.tableName;
    for (const constraint of table.constraints) {
      const statement = `ALTER TABLE ${quoteIdent(tableName)} ADD CONSTRAINT ${quoteIdent(constraint.name)} ${constraint.definition};`;
      if (constraint.type === 'f') foreignKeys.push(statement);
      else constraints.push(statement);
    }
    for (const index of table.indexes) {
      if (index.backingConstraint) continue;
      indexes.push(buildIndexStatement(index, schemaName));
    }
    comments.push(...buildCommentStatements(table));
  }

  const dataStatements = orderedTables.flatMap((table) => buildInsertStatements(table));
  const totalRows = tables.reduce((sum, table) => sum + table.rows.length, 0);
  const header = `-- Golden Stalk database backup\n-- Exported at: ${generatedAt.toISOString()}\n-- Tables: ${tables.length}, rows: ${totalRows}`;
  const sessionSettings = `SET client_encoding = 'UTF8';\nSET standard_conforming_strings = on;`;

  const schemaSql = [
    header,
    sessionSettings,
    'BEGIN;',
    TYPE_PRELUDE_SQL,
    ...tableStatements,
    ...constraints,
    ...indexes,
    ...comments,
    ...foreignKeys,
    'COMMIT;',
    '',
  ].join('\n\n');

  const dataSql = [
    `${header}\n-- Data only`,
    sessionSettings,
    'BEGIN;',
    ...dataStatements,
    'COMMIT;',
    '',
  ].join('\n\n');

  const restoreSql = [
    `${header}\n-- One-shot restore: schema + data + foreign keys`,
    sessionSettings,
    'BEGIN;',
    TYPE_PRELUDE_SQL,
    ...tableStatements,
    ...constraints,
    ...indexes,
    ...comments,
    ...dataStatements,
    ...foreignKeys,
    'COMMIT;',
    '',
  ].join('\n\n');

  const files: Record<string, string> = {
    'schema.sql': schemaSql,
    'data.sql': dataSql,
    'restore.sql': restoreSql,
    'README.txt': buildReadme(tables, generatedAt),
    'manifest.json': `${JSON.stringify(buildManifest(tables, generatedAt), null, 2)}\n`,
    'rls_policies.sql': `${buildRlsPoliciesSql(tables)}\n`,
  };

  for (const table of tables) {
    files[`csv/${table.definition.tableName}.csv`] = buildCsv(table);
  }

  return files;
}
