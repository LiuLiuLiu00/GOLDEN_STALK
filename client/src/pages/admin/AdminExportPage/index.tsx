import React, { useState } from 'react';
import dayjs from 'dayjs';
import { Database, Download, HardDrive, Layers, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  useAdminExportSummary,
  useDownloadDatabaseExport,
} from '@/hooks/use-admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';
import ExportLoadingSkeleton from './components/ExportLoadingSkeleton';
import ExportScopeTable from './components/ExportScopeTable';
import { tr } from '@/lib/admin-i18n';

interface ArchiveContent {
  file: string;
  description: string;
}

interface ExportMetric {
  label: string;
  value: string;
  hint: string;
  icon: React.ComponentType<{ className?: string }>;
}

const ARCHIVE_CONTENTS: ArchiveContent[] = [
  { file: 'restore.sql', description: tr('库结构 + 全量数据 + 外键约束，推荐一次执行恢复') },
  { file: 'schema.sql', description: tr('表、列、主键、索引、注释等库结构') },
  { file: 'data.sql', description: tr('全部业务表的 INSERT 数据脚本') },
  { file: 'csv/<table>.csv', description: tr('每张表一份 UTF-8 CSV，可单独查看或导入') },
  { file: 'manifest.json', description: tr('表清单、字段名、行数与文件清单') },
  { file: 'README.txt', description: tr('备份内容与本地恢复步骤说明') },
  { file: 'rls_policies.sql', description: tr('源平台行级权限策略（可选，本地恢复无需执行）') },
];

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const AdminExportPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const summaryQuery = useAdminExportSummary(token);
  const downloadMutation = useDownloadDatabaseExport(token);
  const [lastExport, setLastExport] = useState<{
    fileName: string;
    tableCount: number;
    rowCount: number;
    sizeBytes: number;
  } | null>(null);

  const handleDownload = async () => {
    if (downloadMutation.isPending) return;
    try {
      const result = await downloadMutation.mutateAsync();
      const url = URL.createObjectURL(result.blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = result.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
      const tableCount = result.tableCount || (summaryQuery.data?.totalTables ?? 0);
      const rowCount = result.rowCount || (summaryQuery.data?.totalRows ?? 0);
      setLastExport({
        fileName: result.fileName,
        tableCount,
        rowCount,
        sizeBytes: result.blob.size,
      });
      toast.success(
        `${tr('已导出')} ${tableCount} ${tr('张表、')}${rowCount.toLocaleString('zh-CN')} ${tr('行数据')}`,
      );
    } catch (error) {
      toast.error(getApiErrorMessage(error, tr('导出备份失败，请稍后重试')));
    }
  };

  const summary = summaryQuery.data;
  const metrics: ExportMetric[] = summary
    ? [
        {
          label: tr('业务数据表'),
          value: `${summary.totalTables} ${tr('张')}`,
          hint: tr('表结构与全部数据'),
          icon: Database,
        },
        {
          label: tr('数据行合计'),
          value: `${summary.totalRows.toLocaleString('zh-CN')} ${tr('行')}`,
          hint: tr('导出时实时统计'),
          icon: Layers,
        },
        {
          label: tr('数据占用空间'),
          value: formatBytes(summary.totalSizeBytes),
          hint: tr('压缩后文件通常更小'),
          icon: HardDrive,
        },
        {
          label: tr('最近导出'),
          value: lastExport ? tr('已生成 ZIP') : tr('尚未导出'),
          hint: lastExport
            ? `${lastExport.tableCount} ${tr('张表')} · ${lastExport.rowCount.toLocaleString('zh-CN')} ${tr('行')} · ${formatBytes(lastExport.sizeBytes)}`
            : tr('点击右上角按钮生成备份'),
          icon: Download,
        },
      ]
    : [];

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title={tr("数据导出")}
        description={tr("一键打包当前数据库结构与全部业务数据，用于备份或本地恢复")}
        actions={
          <Button
            type="button"
            className="gap-2"
            disabled={downloadMutation.isPending || summaryQuery.isPending}
            onClick={() => void handleDownload()}
          >
            {downloadMutation.isPending ? (
              <Loader2 className="size-4 animate-spin" />
            ) : (
              <Download className="size-4" />
            )}
            {downloadMutation.isPending ? tr('正在生成备份…') : tr('一键导出备份')}
          </Button>
        }
      />

      {summaryQuery.isPending ? (
        <ExportLoadingSkeleton />
      ) : summaryQuery.isError || !summary ? (
        <AdminErrorState
          message={getApiErrorMessage(summaryQuery.error, tr('加载导出范围失败'))}
          title={tr("导出信息加载失败")}
          onRetry={() => void summaryQuery.refetch()}
          retrying={summaryQuery.isFetching}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {metrics.map((metric) => {
              const Icon = metric.icon;
              return (
                <div
                  key={metric.label}
                  className="flex flex-col rounded-xl border border-card-border bg-card p-4"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] text-muted-foreground">{metric.label}</span>
                    <span className="flex size-8 items-center justify-center rounded-full bg-accent text-primary">
                      <Icon className="size-4" />
                    </span>
                  </div>
                  <p className="tnum font-display mt-2 text-2xl font-medium leading-tight text-foreground">
                    {metric.value}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground" title={metric.hint}>
                    {metric.hint}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="grid gap-5 xl:grid-cols-2">
            <div className="rounded-xl border border-card-border bg-card p-5">
              <h2 className="font-display text-lg font-medium text-foreground">{tr('导出包内容')}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {tr('下载的 ZIP 包含 SQL 脚本、分表 CSV、清单与恢复说明，可直接用于备份或在本地 PostgreSQL 恢复。')}
              </p>
              <ul className="mt-4 divide-y divide-border">
                {ARCHIVE_CONTENTS.map((item: ArchiveContent) => (
                  <li key={item.file} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 py-2.5">
                    <code className="tnum shrink-0 text-[12px] font-medium text-primary">
                      {item.file}
                    </code>
                    <span className="min-w-0 text-[12px] leading-relaxed text-muted-foreground">
                      {item.description}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-xl border border-card-border bg-card p-5">
              <h2 className="font-display text-lg font-medium text-foreground">{tr('恢复与安全说明')}</h2>
              <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                {tr('本地恢复需要 PostgreSQL 13 及以上版本，建议恢复到空数据库。')}
              </p>
              <ol className="mt-4 space-y-3 text-[12px] leading-relaxed text-foreground">
                <li className="flex gap-2.5">
                  <span className="tnum flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] text-primary">
                    1
                  </span>
                  <span>
                    {tr('创建空库：')}
                    <code className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[11px]">
                      createdb golden_stalk_restore
                    </code>
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tnum flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] text-primary">
                    2
                  </span>
                  <span>
                    {tr('一次恢复：')}
                    <code className="ml-1 rounded bg-muted px-1.5 py-0.5 text-[11px]">
                      psql -d golden_stalk_restore -f restore.sql
                    </code>
                  </span>
                </li>
                <li className="flex gap-2.5">
                  <span className="tnum flex size-5 shrink-0 items-center justify-center rounded-full bg-accent text-[11px] text-primary">
                    3
                  </span>
                  <span>{tr('也可先执行 schema.sql，再执行 data.sql；单张表可直接使用 csv/ 下的 CSV。')}</span>
                </li>
              </ol>
              <div className="mt-4 rounded-lg border border-card-border bg-muted/50 p-3 text-[11px] leading-relaxed text-muted-foreground">
                {tr('导出内容包含管理员密码哈希、登录会话哈希与顾客订单信息，请妥善保管备份文件。 rls_policies.sql 仅在具备相同角色的平台数据库中参考执行。')}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-card-border bg-card p-5">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-lg font-medium text-foreground">{tr('导出范围')}</h2>
                <p className="mt-1 text-[12px] text-muted-foreground">
                  {tr('共')} {summary.totalTables} {tr('张表、')}{summary.totalRows.toLocaleString('zh-CN')} {tr('行数据')}
                  {summary.archiveFileName
                    ? `${tr(' · 预计文件名 ')}${summary.archiveFileName}`
                    : ''}
                </p>
              </div>
              <span className="tnum text-[11px] text-muted-foreground">
                {tr('统计时间')} {dayjs(summary.generatedAt).format('YYYY-MM-DD HH:mm')}
              </span>
            </div>
            <div className="mt-4">
              <ExportScopeTable tables={summary.tables} />
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default AdminExportPage;
