import React from 'react';
import dayjs from 'dayjs';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { OrderDetail, OrderEvent } from '@shared/api.interface';

interface OrderTimelineProps {
  order: OrderDetail;
}

const ORDER_STEPS: string[] = [
  'Order placed',
  'Payment confirmed',
  'Atelier preparing',
  'Shipped',
  'Delivered',
];

type StepState = 'done' | 'current' | 'upcoming';

function getReachedStepIndex(order: OrderDetail): number {
  if (order.status === 'delivered' || order.deliveredAt) return 4;
  if (order.status === 'shipped' || order.shippedAt) return 3;
  if (order.status === 'processing') return 2;
  if (order.status === 'paid' || order.paidAt || order.paymentStatus === 'paid') return 1;
  return 0;
}

const OrderTimeline: React.FC<OrderTimelineProps> = ({ order }) => {
  const isCancelled = order.status === 'cancelled';
  const reachedIndex = getReachedStepIndex(order);
  const events: OrderEvent[] = [...order.events].sort((a: OrderEvent, b: OrderEvent) => {
    if (a.createdAt < b.createdAt) return -1;
    if (a.createdAt > b.createdAt) return 1;
    return 0;
  });

  return (
    <div>
      <h2 className="font-display text-2xl font-medium">Order progress</h2>

      <ol className="mt-6 flex flex-col sm:flex-row">
        {ORDER_STEPS.map((label: string, index: number) => {
          const state: StepState =
            index < reachedIndex ? 'done' : index === reachedIndex ? 'current' : 'upcoming';
          const isLast = index === ORDER_STEPS.length - 1;
          const showAsDone = state === 'done' || (state === 'current' && (index < reachedIndex || order.status === 'delivered'));
          const dotClassName = isCancelled
            ? state === 'upcoming'
              ? 'border-border bg-background text-muted-foreground'
              : 'border-muted-foreground/40 bg-muted text-muted-foreground'
            : state === 'done' || showAsDone
              ? 'border-primary bg-primary text-primary-foreground'
              : state === 'current'
                ? 'border-primary bg-background text-primary ring-4 ring-primary/10'
                : 'border-border bg-background text-muted-foreground';

          return (
            <li
              key={label}
              className={cn(
                'relative flex gap-4 pb-6 last:pb-0 sm:flex-1 sm:flex-col sm:gap-3 sm:pb-0 sm:pr-3',
              )}
            >
              {!isLast ? (
                <span
                  aria-hidden="true"
                  className={cn(
                    'absolute left-[11px] top-6 h-[calc(100%-24px)] w-px sm:left-6 sm:top-[11px] sm:h-px sm:w-[calc(100%-24px)]',
                    index < reachedIndex ? 'bg-primary' : 'bg-border',
                  )}
                />
              ) : null}

              <span
                className={cn(
                  'tnum relative z-10 flex size-6 shrink-0 items-center justify-center rounded-full border text-[11px] font-medium',
                  dotClassName,
                )}
              >
                {!isCancelled && (state === 'done' || showAsDone) ? (
                  <Check className="size-3.5" />
                ) : (
                  index + 1
                )}
              </span>

              <span
                className={cn(
                  'text-sm leading-tight',
                  isCancelled
                    ? state === 'upcoming'
                      ? 'text-muted-foreground'
                      : 'text-foreground/70'
                    : state === 'current' && !showAsDone
                      ? 'font-medium text-primary'
                      : state === 'upcoming'
                        ? 'text-muted-foreground'
                        : 'font-medium text-foreground',
                )}
              >
                {label}
              </span>
            </li>
          );
        })}
      </ol>

      {isCancelled ? (
        <p className="mt-5 rounded-md border border-status-cancelled/25 bg-status-cancelled/8 px-3.5 py-2.5 text-xs leading-relaxed text-status-cancelled">
          This order was cancelled, so no further steps will be taken.
        </p>
      ) : null}

      {events.length > 0 ? (
        <div className="mt-8 border-t border-border pt-6">
          <h3 className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
            Updates
          </h3>
          <ul className="mt-4 space-y-5">
            {events.map((event: OrderEvent) => (
              <li key={event.id} className="flex gap-3.5">
                <span
                  aria-hidden="true"
                  className="mt-1.5 size-2 shrink-0 rounded-full bg-wheat-deep"
                />
                <div className="min-w-0">
                  <p className="text-sm font-medium text-foreground">{event.title}</p>
                  {event.detail ? (
                    <p className="mt-1 break-words text-sm leading-relaxed text-muted-foreground">
                      {event.detail}
                    </p>
                  ) : null}
                  <p className="tnum mt-1.5 text-[11px] text-muted-foreground">
                    {dayjs(event.createdAt).format('MMM D, YYYY · HH:mm')}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
};

export default OrderTimeline;
