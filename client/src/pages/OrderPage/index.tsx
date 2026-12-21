import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import dayjs from 'dayjs';
import { AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import OrderStatusBadge from '@/components/store/OrderStatusBadge';
import { useGuestOrder } from '@client/src/hooks/use-store';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { recallOrderEmail, rememberOrderEmail } from '@client/src/lib/order-storage';
import type { OrderStatus } from '@shared/api.interface';
import OrderItemsPanel from './components/OrderItemsPanel';
import OrderLookupForm from './components/OrderLookupForm';
import OrderSkeleton from './components/OrderSkeleton';
import OrderSummaryPanel from './components/OrderSummaryPanel';
import OrderTimeline from './components/OrderTimeline';
import PendingPaymentPanel from './components/PendingPaymentPanel';

const CONTAINER = 'mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20';

const STATUS_HEADLINES: Record<OrderStatus, string> = {
  pending_payment: 'Your works are reserved.',
  paid: 'Thank you — your order is confirmed.',
  processing: 'Thank you — your order is confirmed.',
  shipped: 'Your work is on its way.',
  delivered: 'Delivered with care.',
  cancelled: 'This order was cancelled.',
};

function getErrorStatus(error: unknown): number | null {
  if (typeof error !== 'object' || error === null) return null;
  if (!('response' in error)) return null;
  const response = error.response;
  if (typeof response !== 'object' || response === null) return null;
  if (!('status' in response)) return null;
  const status = response.status;
  return typeof status === 'number' ? status : null;
}

const OrderPage: React.FC = () => {
  const params = useParams<{ orderNumber: string }>();
  const orderNumber = (params.orderNumber ?? '').trim().toUpperCase();
  const [email, setEmail] = useState<string>(() =>
    orderNumber ? recallOrderEmail(orderNumber) : '',
  );
  const [showLookup, setShowLookup] = useState(false);

  useEffect(() => {
    setEmail(orderNumber ? recallOrderEmail(orderNumber) : '');
    setShowLookup(false);
  }, [orderNumber]);

  const orderQuery = useGuestOrder(orderNumber, email);

  const handleLookup = (nextEmail: string): void => {
    if (!orderNumber) return;
    const normalized = nextEmail.trim().toLowerCase();
    setShowLookup(false);
    if (normalized === email) {
      void orderQuery.refetch();
      return;
    }
    rememberOrderEmail(orderNumber, normalized);
    setEmail(normalized);
  };

  if (!orderNumber) {
    return (
      <section className={CONTAINER}>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Order Tracking
        </p>
        <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">
          We couldn&rsquo;t find that order
        </h1>
        <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground">
          This order link looks incomplete. Open the link from your confirmation email, or explore
          the collection to find your next work.
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link to="/shop">Explore the collection</Link>
        </Button>
      </section>
    );
  }

  if (!email) {
    return (
      <section className={CONTAINER}>
        <div className="mx-auto max-w-lg">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
            Order Tracking
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">View your order</h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            Enter the email address you used at checkout to see payment and shipping updates for
            this order.
          </p>
          <div className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
            <OrderLookupForm
              orderNumber={orderNumber}
              submitLabel="View order"
              onSubmit={handleLookup}
            />
          </div>
        </div>
      </section>
    );
  }

  const errorStatus = orderQuery.isError ? getErrorStatus(orderQuery.error) : null;
  const errorMessage = orderQuery.isError
    ? errorStatus === 404
      ? 'We could not find an order matching that order number and email. Both must match the confirmation we sent — please check them and try again.'
      : getApiErrorMessage(
          orderQuery.error,
          'We could not load this order right now. Please try again in a moment.',
        )
    : '';

  if (orderQuery.isPending) {
    return (
      <section className={CONTAINER}>
        <p className="tnum text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Order {orderNumber}
        </p>
        <div className="mt-6">
          <OrderSkeleton />
        </div>
      </section>
    );
  }

  if (orderQuery.isError || !orderQuery.data) {
    return (
      <section className={CONTAINER}>
        <div className="max-w-2xl">
          <p className="tnum text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
            Order {orderNumber}
          </p>
          <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">
            We couldn&rsquo;t open this order
          </h1>

          <Alert variant="destructive" className="mt-6">
            <AlertCircle className="size-4" />
            <AlertTitle>Order not available</AlertTitle>
            <AlertDescription>{errorMessage}</AlertDescription>
          </Alert>

          <div className="mt-8 rounded-lg border border-border bg-card p-5 sm:p-6">
            <p className="mb-4 text-sm leading-relaxed text-muted-foreground">
              Order number and email must match the confirmation we sent. Try another email below.
            </p>
            <OrderLookupForm
              orderNumber={orderNumber}
              initialEmail={email}
              submitLabel="View order"
              onSubmit={handleLookup}
            />
          </div>

          <Button
            type="button"
            variant="outline"
            className="mt-4"
            disabled={orderQuery.isFetching}
            onClick={() => {
              void orderQuery.refetch();
            }}
          >
            <RefreshCw className={orderQuery.isFetching ? 'size-4 animate-spin' : 'size-4'} />
            Try again
          </Button>
        </div>
      </section>
    );
  }

  const order = orderQuery.data;
  const showPendingPayment =
    order.status === 'pending_payment' && order.paymentStatus !== 'paid';

  return (
    <section className={CONTAINER}>
      <header>
        <p className="tnum text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Order {order.orderNumber}
        </p>
        <h1 className="font-display mt-3 max-w-3xl text-4xl font-medium leading-tight sm:text-5xl">
          {STATUS_HEADLINES[order.status]}
        </h1>

        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
          <OrderStatusBadge status={order.status} />
          <span className="tnum text-xs text-muted-foreground">
            Placed {dayjs(order.createdAt).format('MMMM D, YYYY')}
          </span>
          <span aria-hidden="true" className="text-xs text-muted-foreground">
            ·
          </span>
          <span className="break-all text-xs text-muted-foreground">{order.customerEmail}</span>
          <button
            type="button"
            onClick={() => setShowLookup((value: boolean) => !value)}
            className="text-xs font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
          >
            {showLookup ? 'Close email lookup' : 'Use a different email'}
          </button>
        </div>

        {showLookup ? (
          <div className="mt-5 max-w-lg rounded-lg border border-border bg-card p-5 sm:p-6">
            <OrderLookupForm
              orderNumber={orderNumber}
              initialEmail={email}
              submitLabel="View order"
              onCancel={() => setShowLookup(false)}
              onSubmit={handleLookup}
            />
          </div>
        ) : null}
      </header>

      <div className="mt-10 rounded-lg border border-border bg-card p-5 sm:p-6">
        <OrderTimeline order={order} />
      </div>

      {showPendingPayment ? (
        <PendingPaymentPanel
          orderNumber={order.orderNumber}
          email={email}
          defaultCardholderName={order.customerName}
          totalCents={order.totalCents}
          currency={order.currency}
          items={order.items.map((item) => ({
            productId: item.productId,
            productSlug: item.productSlug,
            productName: item.productName,
            quantity: item.quantity,
            lineTotalCents: item.lineTotalCents,
          }))}
          onPaid={() => {
            void orderQuery.refetch();
          }}
        />
      ) : null}

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div className="space-y-10">
          <OrderItemsPanel order={order} />

          {order.notes ? (
            <section>
              <h2 className="font-display text-2xl font-medium">Note</h2>
              <p className="mt-3 break-words border-l-2 border-wheat-deep pl-4 text-sm leading-relaxed text-foreground/85">
                {order.notes}
              </p>
            </section>
          ) : null}
        </div>

        <OrderSummaryPanel order={order} />
      </div>

      <div className="mt-12 flex flex-col gap-3 border-t border-border pt-8 sm:flex-row sm:items-center">
        <Button asChild variant="outline" size="lg">
          <Link to="/shop">
            Continue exploring the collection
            <ArrowRight className="size-4" />
          </Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/">Back to home</Link>
        </Button>
      </div>
    </section>
  );
};

export default OrderPage;
