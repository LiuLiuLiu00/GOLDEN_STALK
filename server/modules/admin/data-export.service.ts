import { Inject, Injectable, InternalServerErrorException } from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { sql } from 'drizzle-orm';
import { strToU8, zipSync } from 'fflate';
import type {
  AdminExportSummaryResponse,
  AdminExportTable,
} from '@shared/api.interface';
import {
  EXPORT_TABLE_DEFINITIONS,
  type ExportTableDefinition,
} from './data-export.constants';
import {
  buildArchiveFileName,
  buildBackupTextFiles,
  quoteIdent,
  type ExportColumnMeta,
  type ExportConstraintMeta,
  type ExportIndexMeta,
  type ExportPolicyMeta,
  type ExportedTableData,
} from './data-export.formatter';

type DataExportTx = Parameters<Parameters<PostgresJsDatabase['transaction']>[0]>[0];

export interface DatabaseBackupResult {
  buffer: Buffer;
  fileName: string;
  tableCount: number;
  totalRows: number;
  generatedAt: string;
}

function readText(row: Record<string, unknown>, key: string): string {
  const value = row[key];
  if (typeof value === 'string') return value;
  if (value === null || value === undefined) return '';
  return String(value);
}

function readNullableText(row: Record<string, unknown>, key: string): string | null {
  const value = row[key];
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return value;
  return String(value);
}

function readBoolean(row: Record<string, unknown>, key: string): boolean {
  const value = row[key];
  return value === true || value === 't' || value === 'true';
}

function readNumber(row: Record<string, unknown>, key: string): number {
  const value = row[key];
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function readStringArray(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item: unknown) => String(item));
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('{') && trimmed.endsWith('}')) {
      const inner = trimmed.slice(1, -1);
      if (inner === '') return [];
      return inner.split(',').map((item: string) => item.replace(/^"|"$/g, ''));
    }
    return [trimmed];
  }
  return [];
}

function tableRef(schemaName: string, tableName: string): string {
  return `${quoteIdent(schemaName)}.${quoteIdent(tableName)}`;
}

@Injectable()
export class DataExportService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  private async withAdminContext<T>(fn: (tx: DataExportTx) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.store_admin', 'true', true)`);
      return fn(tx);
    });
  }

  private async loadCurrentSchema(tx: DataExportTx): Promise<string> {
    const rows = await tx.execute<Record<string, unknown>>(
      sql`select current_schema() as schema_name`,
    );
    const schemaName = readText(rows[0] ?? {}, 'schema_name');
    if (!schemaName) {
      throw new InternalServerErrorException('无法读取当前数据库结构');
    }
    return schemaName;
  }

  private async loadColumns(
    tx: DataExportTx,
    tableName: string,
  ): Promise<ExportColumnMeta[]> {
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select
        a.attname as column_name,
        format_type(a.atttypid, a.atttypmod) as sql_type,
        t.typname as udt_name,
        a.attnotnull as not_null,
        pg_get_expr(d.adbin, d.adrelid) as default_expr,
        col_description(c.oid, a.attnum) as comment
      from pg_attribute a
      join pg_class c on c.oid = a.attrelid
      join pg_namespace n on n.oid = c.relnamespace
      join pg_type t on t.oid = a.atttypid
      left join pg_attrdef d on d.adrelid = a.attrelid and d.adnum = a.attnum
      where n.nspname = current_schema()
        and c.relname = ${tableName}
        and a.attnum > 0
        and not a.attisdropped
      order by a.attnum
    `);
    return rows.map((row: Record<string, unknown>) => ({
      name: readText(row, 'column_name'),
      sqlType: readText(row, 'sql_type'),
      udtName: readText(row, 'udt_name'),
      notNull: readBoolean(row, 'not_null'),
      defaultValue: readNullableText(row, 'default_expr'),
      comment: readNullableText(row, 'comment'),
    }));
  }

  private async loadConstraints(
    tx: DataExportTx,
    tableName: string,
  ): Promise<ExportConstraintMeta[]> {
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select
        con.conname as name,
        con.contype as type,
        pg_get_constraintdef(con.oid) as definition
      from pg_constraint con
      join pg_class c on c.oid = con.conrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = current_schema()
        and c.relname = ${tableName}
      order by con.contype, con.conname
    `);
    return rows.map((row: Record<string, unknown>) => ({
      name: readText(row, 'name'),
      type: readText(row, 'type'),
      definition: readText(row, 'definition'),
    }));
  }

  private async loadIndexes(
    tx: DataExportTx,
    tableName: string,
  ): Promise<ExportIndexMeta[]> {
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select
        i.relname as index_name,
        pg_get_indexdef(ix.indexrelid) as definition,
        exists (
          select 1
          from pg_constraint con
          where con.conindid = ix.indexrelid
            and con.contype in ('p', 'u')
        ) as backing_constraint
      from pg_index ix
      join pg_class i on i.oid = ix.indexrelid
      join pg_class c on c.oid = ix.indrelid
      join pg_namespace n on n.oid = c.relnamespace
      where n.nspname = current_schema()
        and c.relname = ${tableName}
      order by i.relname
    `);
    return rows.map((row: Record<string, unknown>) => ({
      name: readText(row, 'index_name'),
      definition: readText(row, 'definition'),
      backingConstraint: readBoolean(row, 'backing_constraint'),
    }));
  }

  private async loadPolicies(
    tx: DataExportTx,
    tableName: string,
  ): Promise<ExportPolicyMeta[]> {
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select
        policyname,
        permissive,
        roles,
        cmd,
        qual,
        with_check
      from pg_policies
      where schemaname = current_schema()
        and tablename = ${tableName}
      order by policyname
    `);
    return rows.map((row: Record<string, unknown>) => ({
      name: readText(row, 'policyname'),
      permissive: readText(row, 'permissive'),
      roles: readStringArray(row.roles),
      command: readText(row, 'cmd'),
      usingExpr: readNullableText(row, 'qual'),
      checkExpr: readNullableText(row, 'with_check'),
    }));
  }

  private async loadTableStats(
    tx: DataExportTx,
    tableName: string,
    schemaName: string,
  ): Promise<{ rowCount: number; sizeBytes: number }> {
    const qualifiedTable = tableRef(schemaName, tableName);
    const rows = await tx.execute<Record<string, unknown>>(sql`
      select
        count(*)::int as row_count,
        coalesce(
          (
            select pg_total_relation_size(c.oid)
            from pg_class c
            join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = current_schema()
              and c.relname = ${tableName}
          ),
          0
        )::bigint as size_bytes
      from ${sql.raw(qualifiedTable)}
    `);
    const row = rows[0] ?? {};
    return {
      rowCount: readNumber(row, 'row_count'),
      sizeBytes: readNumber(row, 'size_bytes'),
    };
  }

  private async loadRows(
    tx: DataExportTx,
    tableName: string,
    schemaName: string,
    columns: ExportColumnMeta[],
  ): Promise<Record<string, unknown>[]> {
    if (columns.length === 0) return [];
    const selectList = columns
      .map((column: ExportColumnMeta) => {
        const identifier = quoteIdent(column.name);
        if (column.udtName === 'user_profile') {
          return `(${identifier}).user_id as ${identifier}`;
        }
        return identifier;
      })
      .join(', ');
    const orderColumn = quoteIdent(columns[0].name);
    const queryText = `select ${selectList} from ${tableRef(schemaName, tableName)} order by ${orderColumn}`;
    const rows = await tx.execute<Record<string, unknown>>(sql.raw(queryText));
    return rows.map((row: Record<string, unknown>) => ({ ...row }));
  }

  private async loadTableForExport(
    tx: DataExportTx,
    definition: ExportTableDefinition,
    schemaName: string,
  ): Promise<ExportedTableData> {
    const columns = await this.loadColumns(tx, definition.tableName);
    if (columns.length === 0) {
      throw new InternalServerErrorException(`数据表 ${definition.tableName} 不存在，无法导出`);
    }
    const constraints = await this.loadConstraints(tx, definition.tableName);
    const indexes = await this.loadIndexes(tx, definition.tableName);
    const policies = await this.loadPolicies(tx, definition.tableName);
    const rows = await this.loadRows(tx, definition.tableName, schemaName, columns);
    const stats = await this.loadTableStats(tx, definition.tableName, schemaName);
    return {
      definition,
      columns,
      constraints,
      indexes,
      policies,
      rows,
      sizeBytes: stats.sizeBytes,
    };
  }

  async getSummary(): Promise<AdminExportSummaryResponse> {
    const generatedAt = new Date();
    return this.withAdminContext(async (tx) => {
      const schemaName = await this.loadCurrentSchema(tx);
      const tables: AdminExportTable[] = [];
      for (const definition of EXPORT_TABLE_DEFINITIONS) {
        const columns = await this.loadColumns(tx, definition.tableName);
        if (columns.length === 0) {
          throw new InternalServerErrorException(`数据表 ${definition.tableName} 不存在，无法导出`);
        }
        const stats = await this.loadTableStats(tx, definition.tableName, schemaName);
        tables.push({
          tableName: definition.tableName,
          label: definition.label,
          description: definition.description,
          rowCount: stats.rowCount,
          columnCount: columns.length,
          sizeBytes: stats.sizeBytes,
        });
      }
      return {
        generatedAt: generatedAt.toISOString(),
        archiveFileName: buildArchiveFileName(generatedAt),
        tables,
        totalTables: tables.length,
        totalRows: tables.reduce((sum, table) => sum + table.rowCount, 0),
        totalSizeBytes: tables.reduce((sum, table) => sum + table.sizeBytes, 0),
      };
    });
  }

  async createBackup(): Promise<DatabaseBackupResult> {
    const generatedAt = new Date();
    return this.withAdminContext(async (tx) => {
      const schemaName = await this.loadCurrentSchema(tx);
      const tables: ExportedTableData[] = [];
      for (const definition of EXPORT_TABLE_DEFINITIONS) {
        tables.push(await this.loadTableForExport(tx, definition, schemaName));
      }

      const textFiles = buildBackupTextFiles(tables, schemaName, generatedAt);
      const archiveEntries: Record<string, Uint8Array> = {};
      for (const [fileName, content] of Object.entries(textFiles)) {
        archiveEntries[fileName] = strToU8(content);
      }
      const zipped = zipSync(archiveEntries, { level: 6 });
      const totalRows = tables.reduce((sum, table) => sum + table.rows.length, 0);

      return {
        buffer: Buffer.from(zipped),
        fileName: buildArchiveFileName(generatedAt),
        tableCount: tables.length,
        totalRows,
        generatedAt: generatedAt.toISOString(),
      };
    });
  }
}
