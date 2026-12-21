import React from 'react';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import type { AnalyticsTopPageRow } from '@shared/api.interface';
import { formatCount } from './analytics-format';

const columns: TableColumnsType<AnalyticsTopPageRow> = [
  {
    title: '页面',
    dataIndex: 'title',
    key: 'title',
    width: 380,
    render: (_, record) => (
      <div className="min-w-0">
        <p className="text-[13px] text-foreground">{record.title || '未命名页面'}</p>
        <p className="font-mono break-all text-[11px] text-muted-foreground">{record.path}</p>
      </div>
    ),
  },
  {
    title: '浏览量',
    dataIndex: 'pageViews',
    key: 'pageViews',
    width: 110,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatCount(record.pageViews)}
      </span>
    ),
  },
  {
    title: '访客数',
    dataIndex: 'visitors',
    key: 'visitors',
    width: 110,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatCount(record.visitors)}
      </span>
    ),
  },
];

interface AnalyticsTopPagesTableProps {
  rows: AnalyticsTopPageRow[];
}

const AnalyticsTopPagesTable: React.FC<AnalyticsTopPagesTableProps> = ({ rows }) => {
  return (
    <Table<AnalyticsTopPageRow>
      columns={columns}
      dataSource={rows}
      rowKey="path"
      pagination={false}
      scroll={{ x: 640, y: 380 }}
      locale={{ emptyText: '该时间范围内暂无页面浏览数据' }}
    />
  );
};

export default AnalyticsTopPagesTable;
