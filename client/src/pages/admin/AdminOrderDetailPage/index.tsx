import React from 'react';
import { Link, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import {
  ArrowLeft,
  CreditCard,
  Package,
  PackageSearch,
  StickyNote,
  Truck,
  UserRound,
} from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Button } from '@/components/ui/button';
import OrderStatusBadge from '@/components/store/OrderStatusBadge';
import OrderActionPanel from '@/components/admin/OrderActionPanel';
import { useAdminOrder } from '@/hooks/use-admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { resolveImageUrl } from '@/lib/local-images';
import { cn } from '@/lib/utils';
import {
  FULFILLMENT_STATUS_LABELS_ZH,
  SHIPMENT_STATUS_LABELS_ZH,
  formatUsdExact,
  type OrderDetail,
} from '@shared/api.interface';
import AdminErrorState from '../components/AdminErrorState';
import DemoTag from '../components/DemoTag';
import PaymentStatusBadge from '../components/PaymentStatusBadge';
import { tr } from '@/lib/admin-i18n';

function isNotFoundError(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) return false;
  const response = (error as { response?: { status?: number } }).response;
  return response?.status === 404;
}

const formatDateTime = (value: string | null): string => {
  if (!value) return '—';
  return dayjs(value).format('YYYY-MM-DD HH:mm');
};

const DetailLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <Skeleton className="h-4 w-28" />
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2.5">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-5 w-64" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>
    </div>
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
      <div className="space-y-5">
        <div className="rounded-xl border border-card-border bg-card p-5">
          <Skeleton className="mb-4 h-5 w-24" />
          <div className="space-y-3">
            {Array.from({ length: 2 }).map((_, index) => (
              <div key={index} className="flex items-center gap-3">
                <Skeleton className="h-[70px] w-14 rounded-md" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-3 w-1/3" />
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="rounded-xl border border-card-border bg-card p-5">
          <Skeleton className="mb-4 h-5 w-24" />
          <div className="space-y-3">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton key={index} className="h-8 w-full" />
            ))}
          </div>
        </div>
      </div>
      <div className="space-y-5">
        <Skeleton className="h-40 w-full rounded-xl" />
        <Skeleton className="h-44 w-full rounded-xl" />
        <Skeleton className="h-36 w-full rounded-xl" />
      </div>
    </div>
  </div>
);

const AdminOrderDetailPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const { orderNumber } = useParams<{ orderNumber: string }>();
  const orderKey = orderNumber ?? '';
  const query = useAdminOrder(token, orderKey);

  const backLink = (
    <Link
      to="/admin/orders"
      className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-primary"
    >
      <ArrowLeft className="size-3.5" />
      {tr('返回订单列表')}
    </Link>
  );

  if (query.isPending) {
    return <DetailLoadingSkeleton />;
  }

  if (query.isError || !query.data) {
    if (isNotFoundError(query.error)) {
      return (
        <div className="space-y-5">
          {backLink}
          <Empty className="rounded-xl border border-card-border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageSearch className="size-5" />
              </EmptyMedia>
              <EmptyTitle>{tr('未找到该订单')}</EmptyTitle>
              <EmptyDescription>
                {tr('订单号「')}{orderKey}{tr('」不存在，或已被移除。')}
              </EmptyDescription>
            </EmptyHeader>
            <EmptyContent>
              <Button asChild variant="outline" size="sm">
                <Link to="/admin/orders">{tr('返回订单列表')}</Link>
              </Button>
            </EmptyContent>
          </Empty>
        </div>
      );
    }
    return (
      <div className="space-y-5">
        {backLink}
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载订单失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  const order: OrderDetail = query.data.order;
  const shipment = order.shipment;
  const carrier = shipment?.carrier ?? order.carrier;
  const trackingNumber = shipment?.trackingNumber ?? order.trackingNumber;
  const totalQuantity = order.items.reduce(
    (sum: number, item) => sum + item.quantity,
    0,
  );
  const hasLogistics = Boolean(shipment || carrier || trackingNumber);

  return (
    <div className="space-y-5">
      {backLink}

      <section className="rounded-xl border border-card-border bg-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="tnum text-xl font-medium leading-none text-foreground">
                {order.orderNumber}
              </h1>
              {order.isDemo ? <DemoTag /> : null}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <OrderStatusBadge status={order.status} locale="zh" />
              <PaymentStatusBadge status={order.paymentStatus} />
              <span className="inline-flex items-center rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                {FULFILLMENT_STATUS_LABELS_ZH[order.fulfillmentStatus]}
              </span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground">
              {tr('下单时间')}
            </p>
            <p className="tnum mt-1 text-[13px] text-foreground">
              {formatDateTime(order.createdAt)}
            </p>
          </div>
        </div>
      </section>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.65fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <section className="rounded-xl border border-card-border bg-card">
            <header className="flex items-center gap-2 border-b border-border px-5 py-3.5">
              <Package className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">{tr('商品明细')}</h2>
              <span className="tnum ml-auto text-[12px] text-muted-foreground">
                {totalQuantity} {tr('件')}
              </span>
            </header>
            <ul className="divide-y divide-border px-5">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-start gap-3 py-4">
                  <Image
                    src={resolveImageUrl(item.imageUrl)}
                    alt={`${item.productName} ${tr('作品缩略图')}`}
                    width={56}
                    height={70}
                    className="h-[70px] w-14 shrink-0 rounded-md object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="break-words text-[13px] font-medium text-foreground">
                      {item.productName}
                    </p>
                    <p className="tnum mt-1 text-[12px] text-muted-foreground">
                      {formatUsdExact(item.unitPriceCents)} × {item.quantity}
                    </p>
                  </div>
                  <p className="tnum shrink-0 text-[13px] font-medium text-foreground">
                    {formatUsdExact(item.lineTotalCents)}
                  </p>
                </li>
              ))}
            </ul>
            <div className="space-y-2 border-t border-border px-5 py-4 text-[13px]">
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{tr('小计')}</span>
                <span className="tnum text-foreground">
                  {formatUsdExact(order.subtotalCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-muted-foreground">{tr('运费')}</span>
                <span className="tnum text-foreground">
                  {order.shippingCents === 0 ? tr('免运费') : formatUsdExact(order.shippingCents)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-3 border-t border-border pt-2 text-sm font-medium">
                <span className="text-foreground">{tr('合计')}</span>
                <span className="tnum text-primary">{formatUsdExact(order.totalCents)}</span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-card-border bg-card p-5">
            <h2 className="text-sm font-medium text-foreground">{tr('订单时间线')}</h2>
            {order.events.length === 0 ? (
              <p className="mt-3 text-[13px] text-muted-foreground">{tr('暂无状态记录。')}</p>
            ) : (
              <ol className="mt-4">
                {order.events.map((event, index) => {
                  const isLatest = index === order.events.length - 1;
                  return (
                    <li key={event.id} className="relative flex gap-3 pb-5 last:pb-0">
                      {index < order.events.length - 1 ? (
                        <span
                          className="absolute left-[5px] top-3.5 h-full w-px bg-border"
                          aria-hidden="true"
                        />
                      ) : null}
                      <span
                        className={cn(
                          'relative mt-1 size-[11px] shrink-0 rounded-full border-2',
                          isLatest
                            ? 'border-wheat-deep bg-wheat'
                            : 'border-border bg-card',
                        )}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5">
                          <p
                            className={cn(
                              'text-[13px]',
                              isLatest
                                ? 'font-medium text-foreground'
                                : 'text-foreground/85',
                            )}
                          >
                            {event.title}
                          </p>
                          <time className="tnum text-[11px] text-muted-foreground">
                            {dayjs(event.createdAt).format('YYYY-MM-DD HH:mm')}
                          </time>
                        </div>
                        {event.detail ? (
                          <p className="mt-0.5 break-words text-[12px] text-muted-foreground">
                            {event.detail}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>

          <section className="rounded-xl border border-card-border bg-card p-5">
            <div className="flex items-center gap-2">
              <StickyNote className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">{tr('买家备注')}</h2>
            </div>
            <p className="mt-2 break-words text-[13px] leading-relaxed text-foreground/85">
              {order.notes && order.notes.trim() !== '' ? order.notes : tr('客户未填写备注。')}
            </p>
          </section>
        </div>

        <div className="min-w-0 space-y-5">
          <OrderActionPanel token={token} order={order} />

          <section className="rounded-xl border border-card-border bg-card p-5">
            <div className="flex items-center gap-2">
              <UserRound className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">{tr('客户与收货地址')}</h2>
            </div>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <div>
                <dt className="text-[11px] text-muted-foreground">{tr('姓名')}</dt>
                <dd className="mt-0.5 break-words text-foreground">{order.customerName}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-muted-foreground">{tr('邮箱')}</dt>
                <dd className="mt-0.5 break-words text-foreground">{order.customerEmail}</dd>
              </div>
              {order.customerPhone ? (
                <div>
                  <dt className="text-[11px] text-muted-foreground">{tr('电话')}</dt>
                  <dd className="tnum mt-0.5 text-foreground">{order.customerPhone}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-[11px] text-muted-foreground">{tr('收货地址')}</dt>
                <dd className="mt-0.5 space-y-0.5 break-words text-foreground">
                  <p>{order.shippingAddress.line1}</p>
                  {order.shippingAddress.line2 ? <p>{order.shippingAddress.line2}</p> : null}
                  <p>
                    {order.shippingAddress.city}, {order.shippingAddress.region}{' '}
                    {order.shippingAddress.postalCode}
                  </p>
                  <p>{order.shippingAddress.country}</p>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-xl border border-card-border bg-card p-5">
            <div className="flex items-center gap-2">
              <CreditCard className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">{tr('支付信息')}</h2>
            </div>
            {order.payment ? (
              <dl className="mt-3 space-y-2.5 text-[13px]">
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('支付方式')}</dt>
                  <dd className="tnum text-right text-foreground">
                    {order.payment.cardBrand} ···· {order.payment.cardLast4}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('交易流水')}</dt>
                  <dd className="tnum break-all text-right text-foreground">
                    {order.payment.transactionRef}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('支付金额')}</dt>
                  <dd className="tnum text-right text-foreground">
                    {formatUsdExact(order.payment.amountCents)}
                  </dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('支付时间')}</dt>
                  <dd className="tnum text-right text-foreground">
                    {formatDateTime(order.payment.createdAt)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="mt-3 text-[13px] text-muted-foreground">{tr('尚未支付')}</p>
            )}
          </section>

          <section className="rounded-xl border border-card-border bg-card p-5">
            <div className="flex items-center gap-2">
              <Truck className="size-4 text-muted-foreground" />
              <h2 className="text-sm font-medium text-foreground">{tr('物流信息')}</h2>
            </div>
            {hasLogistics ? (
              <dl className="mt-3 space-y-2.5 text-[13px]">
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('承运商')}</dt>
                  <dd className="text-right text-foreground">{carrier ?? '—'}</dd>
                </div>
                <div className="flex items-start justify-between gap-3">
                  <dt className="shrink-0 text-muted-foreground">{tr('运单号')}</dt>
                  <dd className="tnum break-all text-right text-foreground">
                    {trackingNumber ?? '—'}
                  </dd>
                </div>
                {shipment ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">{tr('物流状态')}</dt>
                    <dd className="text-right text-foreground">
                      {SHIPMENT_STATUS_LABELS_ZH[shipment.status]}
                    </dd>
                  </div>
                ) : null}
                {shipment?.shippedAt ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">{tr('发货时间')}</dt>
                    <dd className="tnum text-right text-foreground">
                      {formatDateTime(shipment.shippedAt)}
                    </dd>
                  </div>
                ) : null}
                {shipment?.deliveredAt ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">{tr('签收时间')}</dt>
                    <dd className="tnum text-right text-foreground">
                      {formatDateTime(shipment.deliveredAt)}
                    </dd>
                  </div>
                ) : null}
                {shipment && !shipment.shippedAt && !shipment.deliveredAt ? (
                  <div className="flex items-start justify-between gap-3">
                    <dt className="shrink-0 text-muted-foreground">{tr('创建时间')}</dt>
                    <dd className="tnum text-right text-foreground">
                      {formatDateTime(shipment.createdAt)}
                    </dd>
                  </div>
                ) : null}
              </dl>
            ) : (
              <p className="mt-3 text-[13px] text-muted-foreground">{tr('尚未发货')}</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};

export default AdminOrderDetailPage;
