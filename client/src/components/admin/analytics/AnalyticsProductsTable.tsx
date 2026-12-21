import React from 'react';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import type { AnalyticsProductRow } from '@shared/api.interface';
import { formatConversionRate, formatCount } from './analytics-format';

const columns: TableColumnsType<AnalyticsProductRow> = [
  {
    title: '作品',
    dataIndex: 'name',
    key: 'name',
    width: 180,
    render: (_, record) => (
      <div className="min-w-0">
        <p className="truncate text-[13px] text-foreground">{record.name || '未命名作品'}</p>
        <p className="font-mono break-all text-[11px] text-muted-foreground">{record.slug}</p>
      </div>
    ),
  },
  {
    title: '商品浏览',
    dataIndex: 'views',
    key: 'views',
    width: 76,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatCount(record.views)}
      </span>
    ),
  },
  {
    title: '加入购物车',
    dataIndex: 'addToCart',
    key: 'addToCart',
    width: 92,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatCount(record.addToCart)}
      </span>
    ),
  },
  {
    title: '成交',
    dataIndex: 'purchases',
    key: 'purchases',
    width: 64,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatCount(record.purchases)}
      </span>
    ),
  },
  {
    title: '浏览→加购率',
    key: 'viewToCart',
    width: 104,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-muted-foreground">
        {formatConversionRate(record.addToCart, record.views)}
      </span>
    ),
  },
  {
    title: '加购→成交率',
    key: 'cartToPurchase',
    width: 104,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-muted-foreground">
        {formatConversionRate(record.purchases, record.addToCart)}
      </span>
    ),
  },
];

interface AnalyticsProductsTableProps {
  rows: AnalyticsProductRow[];
}

const AnalyticsProductsTable: React.FC<AnalyticsProductsTableProps> = ({ rows }) => {
  return (
    <Table<AnalyticsProductRow>
      columns={columns}
      dataSource={rows}
      rowKey="slug"
      pagination={false}
      scroll={{ x: 640, y: 380 }}
      locale={{ emptyText: '该时间范围内暂无商品行为数据' }}
    />
  );
};

export default AnalyticsProductsTable;
