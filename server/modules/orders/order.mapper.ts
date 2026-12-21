import type { PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { asc, desc, eq } from 'drizzle-orm';
import { orderEvent, orderItem, payment, shipment, shopOrder } from '@server/database/schema';
import {
  isFulfillmentStatus,
  isOrderStatus,
  isPaymentStatus,
  isShipmentStatus,
  type FulfillmentStatus,
  type OrderDetail,
  type OrderEvent,
  type OrderItem,
  type OrderStatus,
  type PaymentInfo,
  type PaymentStatus,
  type ShipmentInfo,
  type ShipmentStatus,
  type ShippingAddress,
} from '@shared/api.interface';

type ShopOrderRow = typeof shopOrder.$inferSelect;
type OrderItemRow = typeof orderItem.$inferSelect;
type PaymentRow = typeof payment.$inferSelect;
type ShipmentRow = typeof shipment.$inferSelect;
type OrderEventRow = typeof orderEvent.$inferSelect;

export type QueryExecutor = Pick<PostgresJsDatabase, 'select'>;

function toIso(value: Date | string | null | undefined): string | null {
  if (!value) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toIsoRequired(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function parseShippingAddress(value: unknown): ShippingAddress {
  const source = typeof value === 'string' ? (JSON.parse(value) as unknown) : value;
  if (typeof source !== 'object' || source === null) {
    return {
      line1: '',
      city: '',
      region: '',
      postalCode: '',
      country: '',
    };
  }
  const record = source as Record<string, unknown>;
  const pick = (key: string): string =>
    typeof record[key] === 'string' ? (record[key] as string) : '';
  const address: ShippingAddress = {
    line1: pick('line1'),
    city: pick('city'),
    region: pick('region'),
    postalCode: pick('postalCode'),
    country: pick('country'),
  };
  if (typeof record.line2 === 'string' && record.line2.trim()) {
    address.line2 = record.line2;
  }
  return address;
}

export function mapOrderItem(row: OrderItemRow): OrderItem {
  return {
    id: row.id,
    productId: row.productId ?? null,
    productName: row.productName,
    productSlug: row.productSlug,
    imageUrl: row.imageUrl,
    unitPriceCents: row.unitPriceCents,
    quantity: row.quantity,
    lineTotalCents: row.lineTotalCents,
  };
}

export function mapPayment(row: PaymentRow): PaymentInfo {
  return {
    id: row.id,
    amountCents: row.amountCents,
    currency: row.currency,
    status: row.status,
    method: row.method,
    transactionRef: row.transactionRef,
    cardBrand: row.cardBrand,
    cardLast4: row.cardLast4,
    createdAt: toIsoRequired(row.createdAt),
  };
}

export function mapShipment(row: ShipmentRow): ShipmentInfo {
  const status: ShipmentStatus = isShipmentStatus(row.status) ? row.status : 'label_created';
  return {
    id: row.id,
    carrier: row.carrier,
    trackingNumber: row.trackingNumber,
    status,
    shippedAt: toIso(row.shippedAt),
    deliveredAt: toIso(row.deliveredAt),
    createdAt: toIsoRequired(row.createdAt),
  };
}

export function mapOrderEvent(row: OrderEventRow): OrderEvent {
  return {
    id: row.id,
    eventType: row.eventType,
    title: row.title,
    detail: row.detail ?? null,
    createdAt: toIsoRequired(row.createdAt),
  };
}

export function mapOrderDetail(
  orderRow: ShopOrderRow,
  items: OrderItemRow[],
  paymentRow: PaymentRow | null,
  shipmentRow: ShipmentRow | null,
  events: OrderEventRow[],
): OrderDetail {
  const status: OrderStatus = isOrderStatus(orderRow.status) ? orderRow.status : 'pending_payment';
  const paymentStatus: PaymentStatus = isPaymentStatus(orderRow.paymentStatus)
    ? orderRow.paymentStatus
    : 'unpaid';
  const fulfillmentStatus: FulfillmentStatus = isFulfillmentStatus(orderRow.fulfillmentStatus)
    ? orderRow.fulfillmentStatus
    : 'unfulfilled';
  return {
    id: orderRow.id,
    orderNumber: orderRow.orderNumber,
    customerName: orderRow.customerName,
    customerEmail: orderRow.customerEmail,
    customerPhone: orderRow.customerPhone ?? null,
    shippingAddress: parseShippingAddress(orderRow.shippingAddress),
    subtotalCents: orderRow.subtotalCents,
    shippingCents: orderRow.shippingCents,
    totalCents: orderRow.totalCents,
    currency: orderRow.currency,
    status,
    paymentStatus,
    fulfillmentStatus,
    notes: orderRow.notes ?? null,
    isDemo: orderRow.isDemo,
    trackingNumber: orderRow.trackingNumber ?? null,
    carrier: orderRow.carrier ?? null,
    paidAt: toIso(orderRow.paidAt),
    shippedAt: toIso(orderRow.shippedAt),
    deliveredAt: toIso(orderRow.deliveredAt),
    createdAt: toIsoRequired(orderRow.createdAt),
    items: items.map(mapOrderItem),
    payment: paymentRow ? mapPayment(paymentRow) : null,
    shipment: shipmentRow ? mapShipment(shipmentRow) : null,
    events: events.map(mapOrderEvent),
  };
}

export async function loadOrderDetail(
  executor: QueryExecutor,
  orderRow: ShopOrderRow,
): Promise<OrderDetail> {
  const items = await executor
    .select()
    .from(orderItem)
    .where(eq(orderItem.orderId, orderRow.id))
    .orderBy(asc(orderItem.createdAt));
  const paymentRows = await executor
    .select()
    .from(payment)
    .where(eq(payment.orderId, orderRow.id))
    .orderBy(desc(payment.createdAt))
    .limit(1);
  const shipmentRows = await executor
    .select()
    .from(shipment)
    .where(eq(shipment.orderId, orderRow.id))
    .limit(1);
  const events = await executor
    .select()
    .from(orderEvent)
    .where(eq(orderEvent.orderId, orderRow.id))
    .orderBy(asc(orderEvent.createdAt));

  return mapOrderDetail(orderRow, items, paymentRows[0] ?? null, shipmentRows[0] ?? null, events);
}
