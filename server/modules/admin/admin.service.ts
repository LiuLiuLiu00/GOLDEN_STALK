import {
  BadRequestException,
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { PG_DATABASE, type PostgresJsDatabase } from '@lark-apaas/fullstack-nestjs-core';
import { createHash, pbkdf2Sync, randomBytes, timingSafeEqual } from 'node:crypto';
import {
  and,
  asc,
  count,
  desc,
  eq,
  ilike,
  lte,
  or,
  sql,
  type SQL,
} from 'drizzle-orm';
import {
  adminSession,
  adminUser,
  orderEvent,
  product,
  shipment,
  shopOrder,
} from '@server/database/schema';
import { mapProduct } from '@server/modules/catalog/product.mapper';
import { loadOrderDetail } from '@server/modules/orders/order.mapper';
import {
  isFulfillmentStatus,
  isOrderStatus,
  isPaymentStatus,
  ORDER_STATUSES,
  type AdminLoginResponse,
  type AdminOrderDetailResponse,
  type AdminOrderListResponse,
  type AdminOrderSummary,
  type AdminOverviewResponse,
  type AdminProfile,
  type OrderStatus,
  type Product,
} from '@shared/api.interface';
import type {
  AdminLoginDto,
  AdminOrdersQueryDto,
  ShipOrderDto,
  UpdateProductDto,
} from './admin.dto';

type AdminTx = Parameters<Parameters<PostgresJsDatabase['transaction']>[0]>[0];

interface OrderSummaryRow {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  currency: string;
  status: string;
  paymentStatus: string;
  fulfillmentStatus: string;
  createdAt: Date;
  isDemo: boolean;
  itemCount: number;
}

const orderSummarySelection = {
  orderNumber: shopOrder.orderNumber,
  customerName: shopOrder.customerName,
  customerEmail: shopOrder.customerEmail,
  totalCents: shopOrder.totalCents,
  currency: shopOrder.currency,
  status: shopOrder.status,
  paymentStatus: shopOrder.paymentStatus,
  fulfillmentStatus: shopOrder.fulfillmentStatus,
  createdAt: shopOrder.createdAt,
  isDemo: shopOrder.isDemo,
  itemCount: sql<number>`(select count(*)::int from order_item oi where oi.order_id = ${shopOrder.id})`,
};

function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function toOrderSummary(row: OrderSummaryRow): AdminOrderSummary {
  const status: OrderStatus = isOrderStatus(row.status) ? row.status : 'pending_payment';
  return {
    orderNumber: row.orderNumber,
    customerName: row.customerName,
    customerEmail: row.customerEmail,
    totalCents: row.totalCents,
    currency: row.currency,
    status,
    paymentStatus: isPaymentStatus(row.paymentStatus) ? row.paymentStatus : 'unpaid',
    fulfillmentStatus: isFulfillmentStatus(row.fulfillmentStatus)
      ? row.fulfillmentStatus
      : 'unfulfilled',
    createdAt: row.createdAt instanceof Date ? row.createdAt.toISOString() : new Date(row.createdAt).toISOString(),
    isDemo: row.isDemo,
    itemCount: row.itemCount,
  };
}

@Injectable()
export class AdminService {
  constructor(@Inject(PG_DATABASE) private readonly db: PostgresJsDatabase) {}

  private async withAdminContext<T>(fn: (tx: AdminTx) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select set_config('app.store_admin', 'true', true)`);
      return fn(tx);
    });
  }

  async login(dto: AdminLoginDto): Promise<AdminLoginResponse> {
    const email = dto.email.trim().toLowerCase();
    const [adminRow] = await this.db
      .select()
      .from(adminUser)
      .where(eq(adminUser.email, email))
      .limit(1);
    if (!adminRow) {
      throw new UnauthorizedException('邮箱或密码不正确');
    }
    const derived = pbkdf2Sync(dto.password, adminRow.passwordSalt, 120000, 64, 'sha256');
    const stored = Buffer.from(adminRow.passwordHash, 'hex');
    if (derived.length !== stored.length || !timingSafeEqual(derived, stored)) {
      throw new UnauthorizedException('邮箱或密码不正确');
    }

    const token = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
    await this.db.insert(adminSession).values({
      adminId: adminRow.id,
      tokenHash: hashToken(token),
      expiresAt,
    });

    return {
      token,
      admin: { email: adminRow.email, name: adminRow.name },
    };
  }

  async getProfileByToken(token: string): Promise<AdminProfile | null> {
    const [row] = await this.db
      .select({
        email: adminUser.email,
        name: adminUser.name,
      })
      .from(adminSession)
      .innerJoin(adminUser, eq(adminSession.adminId, adminUser.id))
      .where(
        and(
          eq(adminSession.tokenHash, hashToken(token)),
          sql`${adminSession.expiresAt} > ${new Date().toISOString()}`,
        ),
      )
      .limit(1);
    return row ?? null;
  }

  async logout(token: string): Promise<{ success: boolean }> {
    await this.db
      .delete(adminSession)
      .where(eq(adminSession.tokenHash, hashToken(token)))
      .returning({ id: adminSession.id });
    return { success: true };
  }

  async getOverview(): Promise<AdminOverviewResponse> {
    return this.withAdminContext(async (tx) => {
      const [stats] = await tx
        .select({
          totalOrders: count(),
          pendingPayment: sql<number>`count(*) filter (where ${shopOrder.status} = 'pending_payment')::int`,
          awaitingShipment: sql<number>`count(*) filter (where ${shopOrder.status} in ('paid', 'processing'))::int`,
          inTransit: sql<number>`count(*) filter (where ${shopOrder.status} = 'shipped')::int`,
          delivered: sql<number>`count(*) filter (where ${shopOrder.status} = 'delivered')::int`,
          totalRevenueCents: sql<number>`coalesce(sum(${shopOrder.totalCents}) filter (where ${shopOrder.paymentStatus} = 'paid'), 0)::int`,
        })
        .from(shopOrder);
      const [productCountRow] = await tx.select({ total: count() }).from(product);
      const lowStockRows = await tx
        .select()
        .from(product)
        .where(and(eq(product.isActive, true), lte(product.stock, 2)))
        .orderBy(asc(product.stock))
        .limit(5);
      const recentRows = await tx
        .select(orderSummarySelection)
        .from(shopOrder)
        .orderBy(desc(shopOrder.createdAt))
        .limit(6);

      return {
        totalRevenueCents: stats?.totalRevenueCents ?? 0,
        totalOrders: stats?.totalOrders ?? 0,
        pendingPayment: stats?.pendingPayment ?? 0,
        awaitingShipment: stats?.awaitingShipment ?? 0,
        inTransit: stats?.inTransit ?? 0,
        delivered: stats?.delivered ?? 0,
        productCount: productCountRow?.total ?? 0,
        lowStock: lowStockRows.map(mapProduct),
        recentOrders: recentRows.map(toOrderSummary),
      };
    });
  }

  async listOrders(query: AdminOrdersQueryDto): Promise<AdminOrderListResponse> {
    return this.withAdminContext(async (tx) => {
      const conditions: SQL[] = [];
      if (query.status) conditions.push(eq(shopOrder.status, query.status));
      if (query.q) {
        const pattern = `%${query.q}%`;
        const search = or(
          ilike(shopOrder.orderNumber, pattern),
          ilike(shopOrder.customerName, pattern),
          ilike(shopOrder.customerEmail, pattern),
        );
        if (search) conditions.push(search);
      }
      const whereClause = conditions.length > 0 ? and(...conditions) : undefined;
      const page = query.page ?? 1;
      const pageSize = query.pageSize ?? 10;

      const rows = await tx
        .select(orderSummarySelection)
        .from(shopOrder)
        .where(whereClause)
        .orderBy(desc(shopOrder.createdAt))
        .limit(pageSize)
        .offset((page - 1) * pageSize);
      const [totalRow] = await tx
        .select({ total: count() })
        .from(shopOrder)
        .where(whereClause);
      const countRows = await tx
        .select({ status: shopOrder.status, total: count() })
        .from(shopOrder)
        .groupBy(shopOrder.status);

      const counts: Record<OrderStatus | 'all', number> = {
        all: 0,
        pending_payment: 0,
        paid: 0,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
      };
      for (const status of ORDER_STATUSES) counts[status] = 0;
      for (const row of countRows) {
        counts.all += row.total;
        if (isOrderStatus(row.status)) counts[row.status] = row.total;
      }

      return {
        items: rows.map(toOrderSummary),
        total: totalRow?.total ?? 0,
        counts,
      };
    });
  }

  async getOrder(orderNumber: string): Promise<AdminOrderDetailResponse> {
    return this.withAdminContext(async (tx) => {
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(eq(shopOrder.orderNumber, orderNumber.trim().toUpperCase()))
        .limit(1);
      if (!orderRow) throw new NotFoundException('订单不存在');
      return { order: await loadOrderDetail(tx, orderRow) };
    });
  }

  async startProcessing(orderNumber: string): Promise<AdminOrderDetailResponse> {
    return this.withAdminContext(async (tx) => {
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(eq(shopOrder.orderNumber, orderNumber.trim().toUpperCase()))
        .limit(1)
        .for('update');
      if (!orderRow) throw new NotFoundException('订单不存在');
      if (orderRow.status !== 'paid') {
        throw new ConflictException('只有已付款且待发货的订单可以开始备货');
      }
      const now = new Date();
      const [updated] = await tx
        .update(shopOrder)
        .set({
          status: 'processing',
          fulfillmentStatus: 'processing',
          updatedAt: now,
        })
        .where(eq(shopOrder.id, orderRow.id))
        .returning();
      await tx.insert(orderEvent).values({
        orderId: orderRow.id,
        eventType: 'processing',
        title: 'Atelier preparing your work',
        detail: 'Your work is being inspected, framed and packed by hand.',
      });
      return { order: await loadOrderDetail(tx, updated) };
    });
  }

  async shipOrder(
    orderNumber: string,
    dto: ShipOrderDto,
  ): Promise<AdminOrderDetailResponse> {
    return this.withAdminContext(async (tx) => {
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(eq(shopOrder.orderNumber, orderNumber.trim().toUpperCase()))
        .limit(1)
        .for('update');
      if (!orderRow) throw new NotFoundException('订单不存在');
      if (orderRow.status !== 'paid' && orderRow.status !== 'processing') {
        throw new ConflictException('只有已付款且未发货的订单可以发货');
      }
      const existingShipment = await tx
        .select({ id: shipment.id })
        .from(shipment)
        .where(eq(shipment.orderId, orderRow.id))
        .limit(1);
      if (existingShipment.length > 0) {
        throw new ConflictException('该订单已存在物流记录');
      }
      const now = new Date();
      await tx.insert(shipment).values({
        orderId: orderRow.id,
        carrier: dto.carrier,
        trackingNumber: dto.trackingNumber,
        status: 'in_transit',
        shippedAt: now,
      });
      const [updated] = await tx
        .update(shopOrder)
        .set({
          status: 'shipped',
          fulfillmentStatus: 'shipped',
          carrier: dto.carrier,
          trackingNumber: dto.trackingNumber,
          shippedAt: now,
          updatedAt: now,
        })
        .where(eq(shopOrder.id, orderRow.id))
        .returning();
      await tx.insert(orderEvent).values({
        orderId: orderRow.id,
        eventType: 'shipped',
        title: 'Handed to courier',
        detail: `${dto.carrier} · ${dto.trackingNumber}`,
      });
      return { order: await loadOrderDetail(tx, updated) };
    });
  }

  async markDelivered(orderNumber: string): Promise<AdminOrderDetailResponse> {
    return this.withAdminContext(async (tx) => {
      const [orderRow] = await tx
        .select()
        .from(shopOrder)
        .where(eq(shopOrder.orderNumber, orderNumber.trim().toUpperCase()))
        .limit(1)
        .for('update');
      if (!orderRow) throw new NotFoundException('订单不存在');
      if (orderRow.status !== 'shipped') {
        throw new ConflictException('只有已发货的订单可以标记为已签收');
      }
      const now = new Date();
      const [updated] = await tx
        .update(shopOrder)
        .set({
          status: 'delivered',
          fulfillmentStatus: 'delivered',
          deliveredAt: now,
          updatedAt: now,
        })
        .where(eq(shopOrder.id, orderRow.id))
        .returning();
      await tx
        .update(shipment)
        .set({ status: 'delivered', deliveredAt: now, updatedAt: now })
        .where(eq(shipment.orderId, orderRow.id));
      await tx.insert(orderEvent).values({
        orderId: orderRow.id,
        eventType: 'delivered',
        title: 'Delivered',
        detail: 'Signed for at the delivery address.',
      });
      return { order: await loadOrderDetail(tx, updated) };
    });
  }

  async listProducts(): Promise<Product[]> {
    const rows = await this.db
      .select()
      .from(product)
      .orderBy(asc(product.sortOrder), desc(product.createdAt));
    return rows.map(mapProduct);
  }

  async updateProduct(id: string, dto: UpdateProductDto): Promise<Product> {
    const patch: Partial<typeof product.$inferInsert> = {};
    if (dto.stock !== undefined) patch.stock = dto.stock;
    if (dto.isActive !== undefined) patch.isActive = dto.isActive;
    if (dto.priceCents !== undefined) patch.priceCents = dto.priceCents;
    if (dto.featured !== undefined) patch.featured = dto.featured;
    if (Object.keys(patch).length === 0) {
      throw new BadRequestException('没有可更新的字段');
    }
    patch.updatedAt = new Date();
    return this.withAdminContext(async (tx) => {
      const [updated] = await tx
        .update(product)
        .set(patch)
        .where(eq(product.id, id))
        .returning();
      if (!updated) throw new NotFoundException('商品不存在');
      return mapProduct(updated);
    });
  }
}
