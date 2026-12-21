import React from 'react';
import dayjs from 'dayjs';
import {
  formatUsdExact,
  isShipmentStatus,
  type OrderDetail,
  type ShipmentStatus,
} from '@shared/api.interface';

interface OrderSummaryPanelProps {
  order: OrderDetail;
}

const SHIPMENT_STATUS_TEXT: Record<ShipmentStatus, string> = {
  label_created: 'Label created',
  in_transit: 'In transit',
  delivered: 'Delivered',
};

const BLOCK_HEADING =
  'text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground';

const OrderSummaryPanel: React.FC<OrderSummaryPanelProps> = ({ order }) => {
  const address = order.shippingAddress;
  const shipment = order.shipment;
  const shipmentStatusText =
    shipment && isShipmentStatus(shipment.status)
      ? SHIPMENT_STATUS_TEXT[shipment.status]
      : shipment?.status ?? '';

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium">Order summary</h2>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tnum font-medium text-foreground">
              {formatUsdExact(order.subtotalCents)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="tnum font-medium text-foreground">
              {order.shippingCents === 0 ? 'Complimentary' : formatUsdExact(order.shippingCents)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
            <dt className="font-medium text-foreground">Total</dt>
            <dd className="tnum text-base font-semibold text-foreground">
              {formatUsdExact(order.totalCents)}
            </dd>
          </div>
        </dl>

        <div className="mt-6 space-y-6 border-t border-border pt-5">
          <div>
            <h3 className={BLOCK_HEADING}>Payment</h3>
            {order.payment ? (
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium text-foreground">
                  {order.payment.cardBrand} •••• {order.payment.cardLast4}
                </p>
                <p className="tnum break-all text-xs text-muted-foreground">
                  Ref {order.payment.transactionRef}
                </p>
                <p className="tnum text-xs text-muted-foreground">
                  Paid {dayjs(order.payment.createdAt).format('MMM D, YYYY · HH:mm')}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-sm text-muted-foreground">No payment recorded yet.</p>
            )}
          </div>

          <div>
            <h3 className={BLOCK_HEADING}>Shipping address</h3>
            <p className="mt-2 break-words text-sm leading-relaxed text-foreground">
              {address.line1}
              {address.line2 ? (
                <>
                  <br />
                  {address.line2}
                </>
              ) : null}
              <br />
              {address.city}, {address.region} {address.postalCode}
              <br />
              {address.country}
            </p>
          </div>

          <div>
            <h3 className={BLOCK_HEADING}>Contact</h3>
            <p className="mt-2 break-all text-sm text-foreground">{order.customerEmail}</p>
          </div>

          <div>
            <h3 className={BLOCK_HEADING}>Shipment</h3>
            {shipment ? (
              <div className="mt-2 space-y-1 text-sm">
                <p className="font-medium text-foreground">{shipment.carrier}</p>
                <p className="tnum break-all text-xs text-muted-foreground">
                  {shipment.trackingNumber}
                </p>
                <p className="text-xs text-muted-foreground">{shipmentStatusText}</p>
                {shipment.shippedAt ? (
                  <p className="tnum text-xs text-muted-foreground">
                    Shipped {dayjs(shipment.shippedAt).format('MMM D, YYYY')}
                  </p>
                ) : null}
                {shipment.deliveredAt ? (
                  <p className="tnum text-xs text-muted-foreground">
                    Delivered {dayjs(shipment.deliveredAt).format('MMM D, YYYY')}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Tracking will appear here once your work is handed to the courier.
              </p>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
};

export default OrderSummaryPanel;
