import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import dayjs from 'dayjs';
import { Search, SearchX, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import OrderStatusBadge from '@/components/store/OrderStatusBadge';
import { useAdminOrders } from '@/hooks/use-admin';
import type { AdminOrderListParams } from '@/api/admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import {
  FULFILLMENT_STATUS_LABELS_ZH,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS_ZH,
  formatUsdExact,
  type AdminOrderSummary,
  type OrderStatus,
} from '@shared/api.interface';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';
import DemoTag from '../components/DemoTag';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { tr } from '@/lib/admin-i18n';

type StatusFilter = OrderStatus | 'all';

interface StatusFilterItem {
  value: StatusFilter;
  label: string;
}

const STATUS_FILTERS: StatusFilterItem[] = [
  { value: 'all', label: tr('全部') },
  ...ORDER_STATUSES.map((status): StatusFilterItem => ({
    value: status,
    label: ORDER_STATUS_LABELS_ZH[status],
  })),
];

const orderColumns: TableColumnsType<AdminOrderSummary> = [
  {
    title: tr('订单号'),
    dataIndex: 'orderNumber',
    key: 'orderNumber',
    fixed: 'left',
    width: 170,
    render: (_, record) => (
      <div className="flex items-center gap-1.5">
        <Link
          to={`/admin/orders/${record.orderNumber}`}
          className="tnum text-[13px] font-medium text-primary underline-offset-4 hover:underline"
        >
          {record.orderNumber}
        </Link>
        {record.isDemo ? <DemoTag /> : null}
      </div>
    ),
  },
  {
    title: tr('客户'),
    dataIndex: 'customerName',
    key: 'customerName',
    width: 190,
    render: (_, record) => (
      <div className="min-w-0">
        <p className="truncate text-[13px] text-foreground">{record.customerName}</p>
        <p className="truncate text-[11px] text-muted-foreground">{record.customerEmail}</p>
      </div>
    ),
  },
  {
    title: tr('金额'),
    dataIndex: 'totalCents',
    key: 'totalCents',
    width: 100,
    align: 'right',
    render: (_, record) => (
      <span className="tnum text-[13px] text-foreground">{formatUsdExact(record.totalCents)}</span>
    ),
  },
  {
    title: tr('支付'),
    dataIndex: 'paymentStatus',
    key: 'paymentStatus',
    width: 90,
    render: (_, record) => <PaymentStatusBadge status={record.paymentStatus} />,
  },
  {
    title: tr('发货'),
    dataIndex: 'fulfillmentStatus',
    key: 'fulfillmentStatus',
    width: 90,
    render: (_, record) => (
      <span className="text-[12px] text-foreground/85">
        {FULFILLMENT_STATUS_LABELS_ZH[record.fulfillmentStatus]}
      </span>
    ),
  },
  {
    title: tr('订单状态'),
    dataIndex: 'status',
    key: 'status',
    width: 130,
    render: (_, record) => <OrderStatusBadge status={record.status} locale="zh" />,
  },
  {
    title: tr('下单时间'),
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 150,
    render: (_, record) => (
      <span className="tnum text-[12px] text-muted-foreground">
        {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
      </span>
    ),
  },
  {
    title: tr('操作'),
    key: 'action',
    fixed: 'right',
    width: 80,
    render: (_, record) => (
      <Link
        to={`/admin/orders/${record.orderNumber}`}
        className="text-[13px] font-medium text-primary underline-offset-4 hover:underline"
      >
        {tr('查看')}
      </Link>
    ),
  },
];

const OrdersLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="space-y-2">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-56" />
    </div>
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: 7 }).map((_, index) => (
        <Skeleton key={index} className="h-8 w-24 rounded-md" />
      ))}
    </div>
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="mb-4 flex flex-wrap gap-2">
        <Skeleton className="h-9 w-full max-w-xs" />
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-full" />
        ))}
      </div>
    </div>
  </div>
);

const AdminOrdersPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const [status, setStatus] = useState<StatusFilter>('all');
  const [keyword, setKeyword] = useState('');
  const [submittedKeyword, setSubmittedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const params: AdminOrderListParams = {
    status: status === 'all' ? undefined : status,
    q: submittedKeyword.trim() === '' ? undefined : submittedKeyword.trim(),
    page,
    pageSize,
  };

  const query = useAdminOrders(token, params);
  const counts = query.data?.counts;

  const handleStatusChange = (nextStatus: StatusFilter) => {
    setStatus(nextStatus);
    setPage(1);
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedKeyword(keyword.trim());
    setPage(1);
  };

  const handleClearSearch = () => {
    setKeyword('');
    setSubmittedKeyword('');
    setPage(1);
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    if (nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
      setPage(1);
      return;
    }
    setPage(nextPage);
  };

  if (query.isPending) {
    return <OrdersLoadingSkeleton />;
  }

  const orders = query.data?.items ?? [];
  const total = query.data?.total ?? 0;

  const header = (
    <AdminPageHeader
      title={tr("订单管理")}
      description={tr("按状态筛选与搜索订单，查看支付、发货进度并进入详情处理。")}
    />
  );

  if (query.isError && !query.data) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载订单失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tr("按订单状态筛选")}>
        {STATUS_FILTERS.map((item) => {
          const active = status === item.value;
          return (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              className="gap-1.5"
              onClick={() => handleStatusChange(item.value)}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  'tnum text-[11px]',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {counts?.[item.value] ?? 0}
              </span>
            </Button>
          );
        })}
      </div>

      {query.isError ? (
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载订单失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : null}

      <div className="space-y-4 rounded-xl border border-card-border bg-card p-5">
        <form className="flex flex-wrap items-center gap-2" onSubmit={handleSearchSubmit}>
          <Input
            id="admin-order-search"
            aria-label={tr("搜索订单号、客户或邮箱")}
            placeholder={tr("搜索订单号、客户或邮箱")}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className="min-w-0 flex-1 sm:max-w-xs"
          />
          <Button type="submit" size="sm" variant="secondary">
            <Search className="size-3.5" />
            {tr('搜索')}
          </Button>
          {submittedKeyword !== '' ? (
            <Button type="button" size="sm" variant="ghost" onClick={handleClearSearch}>
              <X className="size-3.5" />
              {tr('清除')}
            </Button>
          ) : null}
          <span className="tnum ml-auto text-[12px] text-muted-foreground">
            {tr('共')} {total} {tr('条订单')}
          </span>
        </form>

        <Table<AdminOrderSummary>
          columns={orderColumns}
          dataSource={orders}
          rowKey="orderNumber"
          loading={query.isFetching}
          scroll={{ x: 1000, y: 500 }}
          locale={{
            emptyText: (
              <Empty className="border-0 p-6 md:p-8">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <SearchX className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle>{tr('没有找到订单')}</EmptyTitle>
                  <EmptyDescription>{tr('换个状态或搜索关键词再试试。')}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ),
          }}
          pagination={
            total > 0
              ? {
                  current: page,
                  pageSize,
                  total,
                  showSizeChanger: true,
                  pageSizeOptions: [10, 20, 50],
                  showTotal: (count: number) => `${tr('共')} ${count} ${tr('条')}`,
                  onChange: handlePageChange,
                }
              : false
          }
        />
      </div>
    </div>
  );
};

export default AdminOrdersPage;
