import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { randomBytes } from 'node:crypto';
import { and, eq, gte, inArray, sql } from 'drizzle-orm';
import {
  orderEvent,
  orderItem,
  payment,
  product,
  shopOrder,
} from '@server/database/schema';
import { extractPostgresErrorCode } from '@server/common/utils/postgres-error';
import {
  calculateShippingCents,
  formatUsdExact,
  type CreateOrderResponse,
  type OrderDetail,
  type PayOrderResponse,
} from '@shared/api.interface';
import { loadOrderDetail, mapPayment } from './order.mapper';
import type { CreateOrderDto, PayOrderDto } from './orders.dto';

const ORDER_NUMBER_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

interface ValidatedCard {
  brand: string;
  last4: string;
  digits: string;
}

function generateOrderNumber(): string {
  const bytes = randomBytes(6);
  let suffix = '';
  for (let index = 0; index < 6; index += 1) {
    suffix += ORDER_NUMBER_ALPHABET[bytes[index] % ORDER_NUMBER_ALPHABET.length];
  }
  return `GS-${suffix}`;
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function luhnCheck(digits: string): boolean {
  let sum = 0;
  let double = false;
  for (let index = digits.length - 1; index >= 0; index -= 1) {
    let digit = Number(digits[index]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

function detectBrand(digits: string): string {
  if (/^4/.test(digits)) return 'Visa';
  if (/^(5[1-5]|2[2-7])/.test(digits)) return 'Mastercard';
  if (/^3[47]/.test(digits)) return 'American Express';
  if (/^6(?:011|5)/.test(digits)) return 'Discover';
  return 'Card';
}

function validateCard(dto: PayOrderDto): ValidatedCard {
  const digits = dto.cardNumber.replace(/\D/g, '');
  if (digits.length < 12 || digits.length > 19 || !luhnCheck(digits)) {
    throw new BadRequestException('The card number is not valid. Please check and try again.');
  }
  const [monthText, yearText] = dto.expiry.split('/');
  const month = Number(monthText);
  const year = 2000 + Number(yearText);
  const now = new Date();
  const currentYear = now.getUTCFullYear();
  const currentMonth = now.getUTCMonth() + 1;
  if (year < currentYear || (year === currentYear && month < currentMonth)) {
    throw new BadRequestException('This card has expired. Please use a valid card.');
  }
  return {
    brand: detectBrand(digits),
    last4: digits.slice(-4),
    digits,
  };
}

@Injectable()
export class OrdersService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  async createOrder(dto: CreateOrderDto): Promise<CreateOrderResponse> {
    const uniqueIds = [...new Set(dto.items.map((item) => item.productId))];
    const rows = await this.db
      .select()
      .from(product)
      .where(and(inArray(product.id, uniqueIds), eq(product.isActive, true)));
    if (rows.length !== uniqueIds.length) {
      throw new BadRequestException('One or more works in your bag are no longer available.');
    }
    const productMap = new Map(rows.map((row) => [row.id, row]));
    const pricedItems = dto.items.map((item) => {
      const row = productMap.get(item.productId);
      if (!row) {
        throw new BadRequestException('One or more works in your bag are no longer available.');
      }
      if (row.stock < item.quantity) {
        throw new ConflictException(`${row.name} does not have enough stock remaining.`);
      }
      return {
        productRow: row,
        quantity: item.quantity,
        lineTotalCents: row.priceCents * item.quantity,
      };
    });

    const subtotalCents = pricedItems.reduce((sum, item) => sum + item.lineTotalCents, 0);
    const shippingCents = calculateShippingCents(subtotalCents);
    const totalCents = subtotalCents + shippingCents;
    const email = normalizeEmail(dto.customer.email);

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const orderNumber = generateOrderNumber();
      try {
        return await this.db.transaction(async (tx) => {
          await tx.execute(sql`select set_config('app.guest_email', ${email}, true)`);

          const [createdOrder] = await tx
            .insert(shopOrder)
            .values({
              orderNumber,
              customerName: dto.customer.fullName.trim(),
              customerEmail: email,
              customerPhone: dto.customer.phone?.trim() || null,
              shippingAddress: {
                line1: dto.shippingAddress.line1.trim(),
                line2: dto.shippingAddress.line2?.trim() || undefined,
                city: dto.shippingAddress.city.trim(),
                region: dto.shippingAddress.region.trim(),
                postalCode: dto.shippingAddress.postalCode.trim(),
                country: dto.shippingAddress.country.trim(),
              },
              subtotalCents,
              shippingCents,
              totalCents,
              currency: 'USD',
              status: 'pending_payment',
              paymentStatus: 'unpaid',
              fulfillmentStatus: 'unfulfilled',
              notes: dto.note?.trim() || null,
              isDemo: false,
            })
            .returning({
              id: shopOrder.id,
              orderNumber: shopOrder.orderNumber,
              totalCents: shopOrder.totalCents,
              currency: shopOrder.currency,
            });

          for (const item of pricedItems) {
            const updated = await tx
              .update(product)
              .set({
                stock: sql`${product.stock} - ${item.quantity}`,
                updatedAt: new Date(),
              })
              .where(
                and(
                  eq(product.id, item.productRow.id),
                  gte(product.stock, item.quantity),
                ),
              )
              .returning({ id: product.id });
            if (updated.length === 0) {
              throw new ConflictException(
                `${item.productRow.name} does not have enough stock remaining.`,
              );
            }
          }

          await tx.insert(orderItem).values(
            pricedItems.map((item) => ({
              orderId: createdOrder.id,
              productId: item.productRow.id,
              productName: item.productRow.name,
              productSlug: item.productRow.slug,
              imageUrl: item.productRow.imageUrl,
              unitPriceCents: item.productRow.priceCents,
              quantity: item.quantity,
              lineTotalCents: item.lineTotalCents,
            })),
          );

          await tx.insert(orderEvent).values({
            orderId: createdOrder.id,
            eventType: 'order_placed',
            title: 'Order placed',
            detail: 'Your work is reserved for 48 hours while payment is completed.',
          });

          return {
            orderNumber: createdOrder.orderNumber,
            totalCents: createdOrder.totalCents,
            currency: createdOrder.currency,
            status: 'pending_payment',
          };
        });
      } catch (error) {
        if (extractPostgresErrorCode(error) === '23505' && attempt < 4) {
          continue;
        }
        throw error;
      }
    }
    throw new ConflictException('We could not generate an order number. Please try again.');
  }

  async getGuestOrder(orderNumber: string, email: string): Promise<OrderDetail> {
    const normalizedEmail = normalizeEmail(email);
    const normalizedNumber = orderNumber.trim().toUpperCase();
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.guest_email', ${normalizedEmail}, true)`);
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(
          and(
            eq(shopOrder.orderNumber, normalizedNumber),
            sql`lower(${shopOrder.customerEmail}) = ${normalizedEmail}`,
          ),
        )
        .limit(1);
      if (!orderRow) {
        throw new NotFoundException(
          'We could not find an order with that number and email address.',
        );
      }
      return loadOrderDetail(tx, orderRow);
    });
  }

  async payOrder(
    orderNumber: string,
    dto: PayOrderDto,
  ): Promise<PayOrderResponse> {
    const validatedCard = validateCard(dto);
    const normalizedEmail = normalizeEmail(dto.email);
    const normalizedNumber = orderNumber.trim().toUpperCase();

    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.guest_email', ${normalizedEmail}, true)`);
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(
          and(
            eq(shopOrder.orderNumber, normalizedNumber),
            sql`lower(${shopOrder.customerEmail}) = ${normalizedEmail}`,
          ),
        )
        .limit(1)
        .for('update');
      if (!orderRow) {
        throw new NotFoundException(
          'We could not find an order with that number and email address.',
        );
      }
      if (orderRow.paymentStatus === 'paid') {
        throw new ConflictException('This order has already been paid.');
      }
      if (orderRow.status === 'cancelled') {
        throw new BadRequestException('This order has been cancelled.');
      }
      if (orderRow.status !== 'pending_payment') {
        throw new ConflictException('This order is not awaiting payment.');
      }
      if (validatedCard.last4 === '0002') {
        throw new BadRequestException(
          'Your card was declined. Please try another payment method.',
        );
      }

      const now = new Date();
      const [paymentRow] = await tx
        .insert(payment)
        .values({
          orderId: orderRow.id,
          amountCents: orderRow.totalCents,
          currency: orderRow.currency,
          status: 'succeeded',
          method: 'card',
          transactionRef: `PAY-${randomBytes(6).toString('hex').toUpperCase()}`,
          cardBrand: validatedCard.brand,
          cardLast4: validatedCard.last4,
        })
        .returning();

      const [updatedOrder] = await tx
        .update(shopOrder)
        .set({
          status: 'paid',
          paymentStatus: 'paid',
          fulfillmentStatus: 'unfulfilled',
          paidAt: now,
          updatedAt: now,
        })
        .where(eq(shopOrder.id, orderRow.id))
        .returning();

      await tx.insert(orderEvent).values({
        orderId: orderRow.id,
        eventType: 'payment_confirmed',
        title: 'Payment confirmed',
        detail: `${validatedCard.brand} ending ${validatedCard.last4} · ${formatUsdExact(orderRow.totalCents)}`,
      });

      const order = await loadOrderDetail(tx, updatedOrder);
      return { order, payment: mapPayment(paymentRow) };
    });
  }
}
