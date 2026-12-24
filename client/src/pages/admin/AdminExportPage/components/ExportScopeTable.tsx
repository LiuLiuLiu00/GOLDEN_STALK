import React from 'react';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import type { AdminExportTable } from '@shared/api.interface';
import { tr } from '@/lib/admin-i18n';

interface ExportScopeTableProps {
  tables: AdminExportTable[];
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const columns: TableColumnsType<AdminExportTable> = [
  {
    title: tr('数据表'),
    dataIndex: 'tableName',
    key: 'tableName',
    fixed: 'left',
    width: 225,
    render: (_, record) => (
      <div className="min-w-0">
        <code className="tnum block truncate text-[12px] font-medium text-foreground">
          {record.tableName}
        </code>
        <p className="mt-0.5 truncate text-[12px] text-muted-foreground">{record.label}</p>
      </div>
    ),
  },
  {
    title: tr('包含内容'),
    dataIndex: 'description',
    key: 'description',
    width: 300,
    render: (_, record) => (
      <span className="text-[12px] leading-relaxed text-muted-foreground">
        {record.description}
      </span>
    ),
  },
  {
    title: tr('字段'),
    dataIndex: 'columnCount',
    key: 'columnCount',
    width: 76,
    align: 'right',
    render: (_, record) => (
      <span className="tnum text-[12px] text-muted-foreground">{record.columnCount}</span>
    ),
  },
  {
    title: tr('行数'),
    dataIndex: 'rowCount',
    key: 'rowCount',
    width: 96,
    align: 'right',
    render: (_, record) => (
      <span className="tnum text-[13px] font-medium text-foreground">
        {record.rowCount.toLocaleString('zh-CN')}
      </span>
    ),
  },
  {
    title: tr('占用空间'),
    dataIndex: 'sizeBytes',
    key: 'sizeBytes',
    width: 100,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[12px] text-muted-foreground">
        {formatBytes(record.sizeBytes)}
      </span>
    ),
  },
];

const ExportScopeTable: React.FC<ExportScopeTableProps> = ({ tables }) => {
  return (
    <Table
      columns={columns}
      dataSource={tables}
      rowKey="tableName"
      size="small"
      pagination={false}
      scroll={{ x: 800, y: 500 }}
    />
  );
};

export default ExportScopeTable;
