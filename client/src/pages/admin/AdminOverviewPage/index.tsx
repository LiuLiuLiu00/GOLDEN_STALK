import React from 'react';
import { Link } from 'react-router-dom';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import dayjs from 'dayjs';
import { PackageOpen } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import OrderStatusBadge from '@/components/store/OrderStatusBadge';
import { useAdminOverview } from '@/hooks/use-admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { resolveImageUrl } from '@/lib/local-images';
import { cn } from '@/lib/utils';
import {
  formatUsdExact,
  type AdminOrderSummary,
} from '@shared/api.interface';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';
import DemoTag from '../components/DemoTag';
import { tr } from '@/lib/admin-i18n';

const recentOrderColumns: TableColumnsType<AdminOrderSummary> = [
  {
    title: tr('订单号'),
    dataIndex: 'orderNumber',
    key: 'orderNumber',
    width: 175,
    render: (_, record) => (
      <div className="flex items-center gap-1.5">
        <Link
          to={`/admin/orders/${record.orderNumber}`}
          className="tnum whitespace-nowrap text-[13px] font-medium text-primary underline-offset-4 hover:underline"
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
    width: 150,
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
    width: 105,
    align: 'right',
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[13px] text-foreground">
        {formatUsdExact(record.totalCents)}
      </span>
    ),
  },
  {
    title: tr('状态'),
    dataIndex: 'status',
    key: 'status',
    width: 122,
    render: (_, record) => <OrderStatusBadge status={record.status} locale="zh" />,
  },
  {
    title: tr('下单时间'),
    dataIndex: 'createdAt',
    key: 'createdAt',
    width: 140,
    render: (_, record) => (
      <span className="tnum whitespace-nowrap text-[12px] text-muted-foreground">
        {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
      </span>
    ),
  },
];

interface OverviewMetric {
  label: string;
  value: string;
  hint: string;
  emphasis?: boolean;
}

const OverviewLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="space-y-2">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-56" />
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {Array.from({ length: 6 }).map((_, index) => (
        <Skeleton key={index} className="h-[96px] w-full rounded-xl" />
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
      <div className="rounded-xl border border-card-border bg-card p-5">
        <Skeleton className="mb-4 h-5 w-24" />
        <div className="space-y-2.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-11 w-full" />
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-card-border bg-card p-5">
        <Skeleton className="mb-4 h-5 w-24" />
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  </div>
);

const AdminOverviewPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const query = useAdminOverview(token);

  if (query.isPending) {
    return <OverviewLoadingSkeleton />;
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title={tr("店铺概览")} description={tr("订单、营收与库存的实时概况")} />
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载概览失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  const overview = query.data;

  const metrics: OverviewMetric[] = [
    {
      label: tr('总营收'),
      value: formatUsdExact(overview.totalRevenueCents),
      hint: tr('已付款订单累计'),
      emphasis: true,
    },
    { label: tr('订单总数'), value: String(overview.totalOrders), hint: tr('全部订单') },
    { label: tr('待付款'), value: String(overview.pendingPayment), hint: tr('等待客户付款') },
    {
      label: tr('待发货 / 备货中'),
      value: String(overview.awaitingShipment),
      hint: tr('已付款待发货'),
    },
    { label: tr('运输中'), value: String(overview.inTransit), hint: tr('已发货在途') },
    { label: tr('已签收'), value: String(overview.delivered), hint: tr('已完成订单') },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader title={tr("店铺概览")} description={tr("订单、营收与库存的实时概况")} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {metrics.map((metric) => (
          <div
            key={metric.label}
            className="flex flex-col rounded-xl border border-card-border bg-card p-4"
          >
            <div className="flex items-center gap-2">
              <span
                className={cn(
                  'h-px w-4',
                  metric.emphasis ? 'bg-wheat-deep' : 'bg-border',
                )}
                aria-hidden="true"
              />
              <p className="text-xs text-muted-foreground">{metric.label}</p>
            </div>
            <p
              className={cn(
                'tnum mt-2 text-2xl font-medium leading-none',
                metric.emphasis ? 'text-primary' : 'text-foreground',
              )}
            >
              {metric.value}
            </p>
            <p className="mt-3 border-t border-border pt-2 text-[11px] text-muted-foreground">
              {metric.hint}
            </p>
          </div>
        ))}
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.95fr)_minmax(0,1fr)]">
        <section className="min-w-0 rounded-xl border border-card-border bg-card">
          <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-medium text-foreground">{tr('最近订单')}</h2>
            <Link
              to="/admin/orders"
              className="text-[12px] text-primary underline-offset-4 hover:underline"
            >
              {tr('查看全部')}
            </Link>
          </header>
          <div className="p-2 sm:p-3">
            <Table<AdminOrderSummary>
              columns={recentOrderColumns}
              dataSource={overview.recentOrders}
              rowKey="orderNumber"
              pagination={false}
              scroll={{ x: 692, y: 500 }}
              locale={{ emptyText: tr('暂无订单') }}
            />
          </div>
        </section>

        <section className="min-w-0 rounded-xl border border-card-border bg-card">
          <header className="flex items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 className="text-sm font-medium text-foreground">{tr('低库存作品')}</h2>
            <span className="tnum text-[12px] text-muted-foreground">
              {tr('作品总数')} {overview.productCount}
            </span>
          </header>
          {overview.lowStock.length === 0 ? (
            <Empty className="border-0 p-6 md:p-8">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <PackageOpen className="size-5" />
                </EmptyMedia>
                <EmptyTitle>{tr('库存充足')}</EmptyTitle>
                <EmptyDescription>{tr('当前没有库存告急的作品。')}</EmptyDescription>
              </EmptyHeader>
            </Empty>
          ) : (
            <ul className="divide-y divide-border px-5">
              {overview.lowStock.map((product) => (
                <li key={product.id}>
                  <Link
                    to="/admin/products"
                    className="group flex items-center gap-3 py-3"
                    aria-label={`${tr('查看作品')} ${product.name} ${tr('的库存')}`}
                  >
                    <Image
                      src={resolveImageUrl(product.imageUrl)}
                      alt={`${product.name} ${tr('作品缩略图')}`}
                      width={40}
                      height={50}
                      className="h-[50px] w-10 shrink-0 rounded-md object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-[13px] font-medium text-foreground transition-colors group-hover:text-primary">
                        {product.name}
                      </p>
                      <p className="tnum mt-0.5 text-[11px] text-muted-foreground">
                        {formatUsdExact(product.priceCents)}
                      </p>
                    </div>
                    <span
                      className={cn(
                        'tnum shrink-0 text-[13px] font-medium',
                        product.stock <= 2 ? 'text-warning' : 'text-foreground',
                      )}
                    >
                      {tr('库存')} {product.stock}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminOverviewPage;
