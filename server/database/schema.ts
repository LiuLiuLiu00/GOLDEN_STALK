/* eslint-disable */
/** auto generated, do not edit */
import { sql } from 'drizzle-orm';
import { boolean, foreignKey, index, integer, jsonb, pgTable, text, uniqueIndex, uuid, varchar, customType } from "drizzle-orm/pg-core"

export const customTimestamptz = customType<{
  data: Date;
  driverData: string;
  config: { precision?: number };
}>({
  dataType(config) {
    const precision = typeof config?.precision !== 'undefined'
      ? ` (${config.precision})`
      : '';
    return `timestamptz${precision}`;
  },
  toDriver(value: Date | string | number) {
    if (value == null) return value as any;
    if (typeof value === 'number') return new Date(value).toISOString();
    if (typeof value === 'string') return value;
    if (value instanceof Date) return value.toISOString();
    throw new Error('Invalid timestamp value');
  },
  fromDriver(value: string | Date): Date {
    if (value instanceof Date) return value;
    return new Date(value);
  },
});

export const userProfile = customType<{
  data: string;
  driverData: string;
}>({
  dataType() {
    return 'user_profile';
  },
  toDriver(value: string) {
    return sql`ROW(${value})::user_profile`;
  },
  fromDriver(value: string) {
    const [userId] = value.slice(1, -1).split(',');
    return userId.trim();
  },
});

export type FileAttachment = {
  bucket_id: string;
  file_path: string;
};

export const fileAttachment = customType<{
  data: FileAttachment;
  driverData: string;
}>({
  dataType() {
    return 'file_attachment';
  },
  toDriver(value: FileAttachment) {
    return sql`ROW(${value.bucket_id},${value.file_path})::file_attachment`;
  },
  fromDriver(value: string): FileAttachment {
    const [bucketId, filePath] = value.slice(1, -1).split(',');
    return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
  },
});

export function escapeLiteral(str: string): string {
  return "'" + str.replace(/'/g, "''") + "'";
}

export const userProfileArray = customType<{
  data: string[];
  driverData: string;
}>({
  dataType() {
    return 'user_profile[]';
  },
  toDriver(value: string[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::user_profile[]`;
    }
    const elements = value.map(id => `ROW(${escapeLiteral(id)})::user_profile`).join(',');
    return sql.raw(`ARRAY[${elements}]::user_profile[]`);
  },
  fromDriver(value: string): string[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => m.slice(1, -1).split(',')[0].trim());
  },
});

export const fileAttachmentArray = customType<{
  data: FileAttachment[];
  driverData: string;
}>({
  dataType() {
    return 'file_attachment[]';
  },
  toDriver(value: FileAttachment[]) {
    if (!value || value.length === 0) {
      return sql`'{}'::file_attachment[]`;
    }
    const elements = value.map(f =>
      `ROW(${escapeLiteral(f.bucket_id)},${escapeLiteral(f.file_path)})::file_attachment`
    ).join(',');
    return sql.raw(`ARRAY[${elements}]::file_attachment[]`);
  },
  fromDriver(value: string): FileAttachment[] {
    if (!value || value === '{}') return [];
    const inner = value.slice(1, -1);
    const matches = inner.match(/\([^)]*\)/g) || [];
    return matches.map(m => {
      const [bucketId, filePath] = m.slice(1, -1).split(',');
      return { bucket_id: bucketId.trim(), file_path: filePath.trim() };
    });
  },
});

export const contactMessage = pgTable("contact_message", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: varchar("name", { length: 120 }).notNull(),
  email: varchar("email", { length: 200 }).notNull(),
  topic: varchar("topic", { length: 32 }).notNull().default('general'),
  message: text("message").notNull(),
  status: varchar("status", { length: 24 }).notNull().default('new'),
  adminNote: text("admin_note"),
  visitorId: varchar("visitor_id", { length: 64 }),
  pagePath: varchar("page_path", { length: 255 }),
  isDemo: boolean("is_demo").notNull().default(false),
  repliedAt: customTimestamptz("replied_at", { precision: 3 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_contact_message_created_at").on(table.createdAt),
  index("idx_contact_message_status").on(table.status),
  index("idx_contact_message_email").on(table.email),
]);

export const sourceSurvey = pgTable("source_survey", {
  id: uuid("id").primaryKey().defaultRandom(),
  visitorId: varchar("visitor_id", { length: 64 }).notNull().unique(),
  sourceKey: varchar("source_key", { length: 32 }).notNull(),
  sourceLabel: varchar("source_label", { length: 120 }).notNull(),
  detail: varchar("detail", { length: 240 }),
  isDemo: boolean("is_demo").notNull().default(false),
  submittedAt: customTimestamptz("submitted_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_source_survey_visitor_id").on(table.visitorId),
  index("idx_source_survey_submitted_at").on(table.submittedAt),
  index("idx_source_survey_source_key").on(table.sourceKey),
]);

export const analyticsEvent = pgTable("analytics_event", {
  id: uuid("id").primaryKey().defaultRandom(),
  visitorId: varchar("visitor_id", { length: 64 }).notNull(),
  sessionId: varchar("session_id", { length: 64 }).notNull(),
  eventType: varchar("event_type", { length: 48 }).notNull(),
  pagePath: varchar("page_path", { length: 255 }).notNull(),
  pageTitle: varchar("page_title", { length: 200 }),
  referrer: text("referrer"),
  sourceChannel: varchar("source_channel", { length: 40 }).notNull().default('direct'),
  utmSource: varchar("utm_source", { length: 120 }),
  utmMedium: varchar("utm_medium", { length: 120 }),
  utmCampaign: varchar("utm_campaign", { length: 120 }),
  country: varchar("country", { length: 80 }).notNull().default('Unknown'),
  region: varchar("region", { length: 80 }),
  city: varchar("city", { length: 80 }),
  deviceType: varchar("device_type", { length: 24 }).notNull().default('desktop'),
  browser: varchar("browser", { length: 64 }),
  os: varchar("os", { length: 64 }),
  productId: uuid("product_id"),
  productSlug: varchar("product_slug", { length: 160 }),
  productName: varchar("product_name", { length: 200 }),
  valueCents: integer("value_cents"),
  currency: varchar("currency", { length: 8 }),
  orderNumber: varchar("order_number", { length: 32 }),
  /**
   * @type { source?: string, detail?: string, itemCount?: number }
   */
  metadata: jsonb("metadata"),
  isDemo: boolean("is_demo").notNull().default(false),
  occurredAt: customTimestamptz("occurred_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_analytics_event_occurred_at").on(table.occurredAt),
  index("idx_analytics_event_visitor_id").on(table.visitorId),
  index("idx_analytics_event_session_id").on(table.sessionId),
  index("idx_analytics_event_type").on(table.eventType),
  index("idx_analytics_event_source").on(table.sourceChannel),
  index("idx_analytics_event_country").on(table.country),
  index("idx_analytics_event_device").on(table.deviceType),
  index("idx_analytics_event_product_slug").on(table.productSlug),
]);

export const analyticsVisitor = pgTable("analytics_visitor", {
  id: uuid("id").primaryKey().defaultRandom(),
  visitorId: varchar("visitor_id", { length: 64 }).notNull().unique(),
  firstSeenAt: customTimestamptz("first_seen_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  lastSeenAt: customTimestamptz("last_seen_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  firstLandingPage: varchar("first_landing_page", { length: 255 }),
  firstReferrer: text("first_referrer"),
  firstSourceChannel: varchar("first_source_channel", { length: 40 }).notNull().default('direct'),
  firstUtmSource: varchar("first_utm_source", { length: 120 }),
  firstUtmMedium: varchar("first_utm_medium", { length: 120 }),
  firstUtmCampaign: varchar("first_utm_campaign", { length: 120 }),
  country: varchar("country", { length: 80 }).notNull().default('Unknown'),
  region: varchar("region", { length: 80 }),
  city: varchar("city", { length: 80 }),
  deviceType: varchar("device_type", { length: 24 }).notNull().default('desktop'),
  browser: varchar("browser", { length: 64 }),
  os: varchar("os", { length: 64 }),
  sessionCount: integer("session_count").notNull().default(1),
  pageViewCount: integer("page_view_count").notNull().default(0),
  isDemo: boolean("is_demo").notNull().default(false),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_analytics_visitor_visitor_id").on(table.visitorId),
  index("idx_analytics_visitor_first_seen_at").on(table.firstSeenAt),
  index("idx_analytics_visitor_source").on(table.firstSourceChannel),
  index("idx_analytics_visitor_country").on(table.country),
]);

export const adminSession = pgTable("admin_session", {
  id: uuid("id").primaryKey().defaultRandom(),
  adminId: uuid("admin_id").notNull(),
  tokenHash: varchar("token_hash", { length: 128 }).notNull().unique(),
  expiresAt: customTimestamptz("expires_at", { precision: 3 }).notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_admin_session_token_hash").on(table.tokenHash),
  index("idx_admin_session_admin_id").on(table.adminId),
  foreignKey({
    columns: [table.adminId],
    foreignColumns: [adminUser.id],
    name: "admin_session_admin_id_fkey",
  }).onDelete("cascade"),
]);

export const adminUser = pgTable("admin_user", {
  id: uuid("id").primaryKey().defaultRandom(),
  email: varchar("email", { length: 200 }).notNull().unique(),
  name: varchar("name", { length: 120 }).notNull(),
  passwordHash: varchar("password_hash", { length: 255 }).notNull(),
  passwordSalt: varchar("password_salt", { length: 128 }).notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_admin_user_email").on(table.email),
]);

export const orderEvent = pgTable("order_event", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  eventType: varchar("event_type", { length: 40 }).notNull(),
  title: varchar("title", { length: 160 }).notNull(),
  detail: text("detail"),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_order_event_order_id").on(table.orderId),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [shopOrder.id],
    name: "order_event_order_id_fkey",
  }).onDelete("cascade"),
]);

export const shipment = pgTable("shipment", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull().unique(),
  carrier: varchar("carrier", { length: 80 }).notNull(),
  trackingNumber: varchar("tracking_number", { length: 120 }).notNull(),
  status: varchar("status", { length: 32 }).notNull().default('in_transit'),
  shippedAt: customTimestamptz("shipped_at", { precision: 3 }),
  deliveredAt: customTimestamptz("delivered_at", { precision: 3 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("shipment_order_id_key").on(table.orderId),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [shopOrder.id],
    name: "shipment_order_id_fkey",
  }).onDelete("cascade"),
]);

export const payment = pgTable("payment", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  amountCents: integer("amount_cents").notNull(),
  currency: varchar("currency", { length: 8 }).notNull().default('USD'),
  status: varchar("status", { length: 24 }).notNull().default('succeeded'),
  method: varchar("method", { length: 40 }).notNull().default('card'),
  transactionRef: varchar("transaction_ref", { length: 80 }).notNull(),
  cardBrand: varchar("card_brand", { length: 40 }).notNull(),
  cardLast4: varchar("card_last4", { length: 4 }).notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_payment_order_id").on(table.orderId),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [shopOrder.id],
    name: "payment_order_id_fkey",
  }).onDelete("cascade"),
]);

export const orderItem = pgTable("order_item", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderId: uuid("order_id").notNull(),
  productId: uuid("product_id"),
  productName: varchar("product_name", { length: 200 }).notNull(),
  productSlug: varchar("product_slug", { length: 160 }).notNull(),
  imageUrl: text("image_url").notNull(),
  unitPriceCents: integer("unit_price_cents").notNull(),
  quantity: integer("quantity").notNull(),
  lineTotalCents: integer("line_total_cents").notNull(),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  index("idx_order_item_order_id").on(table.orderId),
  foreignKey({
    columns: [table.orderId],
    foreignColumns: [shopOrder.id],
    name: "order_item_order_id_fkey",
  }).onDelete("cascade"),
  foreignKey({
    columns: [table.productId],
    foreignColumns: [product.id],
    name: "order_item_product_id_fkey",
  }),
]);

export const shopOrder = pgTable("shop_order", {
  id: uuid("id").primaryKey().defaultRandom(),
  orderNumber: varchar("order_number", { length: 32 }).notNull().unique(),
  customerName: varchar("customer_name", { length: 160 }).notNull(),
  customerEmail: varchar("customer_email", { length: 200 }).notNull(),
  customerPhone: varchar("customer_phone", { length: 40 }),
  /**
   * @type { line1: string, line2?: string, city: string, region: string, postalCode: string, country: string }
   */
  shippingAddress: jsonb("shipping_address").notNull(),
  subtotalCents: integer("subtotal_cents").notNull(),
  shippingCents: integer("shipping_cents").notNull(),
  totalCents: integer("total_cents").notNull(),
  currency: varchar("currency", { length: 8 }).notNull().default('USD'),
  status: varchar("status", { length: 32 }).notNull().default('pending_payment'),
  paymentStatus: varchar("payment_status", { length: 32 }).notNull().default('unpaid'),
  fulfillmentStatus: varchar("fulfillment_status", { length: 32 }).notNull().default('unfulfilled'),
  notes: text("notes"),
  isDemo: boolean("is_demo").notNull().default(false),
  trackingNumber: varchar("tracking_number", { length: 120 }),
  carrier: varchar("carrier", { length: 80 }),
  paidAt: customTimestamptz("paid_at", { precision: 3 }),
  shippedAt: customTimestamptz("shipped_at", { precision: 3 }),
  deliveredAt: customTimestamptz("delivered_at", { precision: 3 }),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_shop_order_number").on(table.orderNumber),
  index("idx_shop_order_email").on(table.customerEmail),
  index("idx_shop_order_status").on(table.status),
  index("idx_shop_order_created_at").on(table.createdAt),
]);

export const product = pgTable("product", {
  id: uuid("id").primaryKey().defaultRandom(),
  slug: varchar("slug", { length: 160 }).notNull().unique(),
  name: varchar("name", { length: 200 }).notNull(),
  subtitle: varchar("subtitle", { length: 240 }).notNull(),
  description: text("description").notNull(),
  story: text("story").notNull(),
  category: varchar("category", { length: 40 }).notNull(),
  priceCents: integer("price_cents").notNull(),
  compareAtCents: integer("compare_at_cents"),
  currency: varchar("currency", { length: 8 }).notNull().default('USD'),
  imageUrl: text("image_url").notNull(),
  dimensions: varchar("dimensions", { length: 80 }).notNull(),
  edition: varchar("edition", { length: 80 }).notNull(),
  craftTime: varchar("craft_time", { length: 80 }).notNull(),
  materials: text("materials").notNull(),
  badge: varchar("badge", { length: 80 }),
  stock: integer("stock").notNull().default(0),
  featured: boolean("featured").notNull().default(false),
  isActive: boolean("is_active").notNull().default(true),
  sortOrder: integer("sort_order").notNull().default(0),
  // System field: Creation time (auto-filled, do not modify)
  createdAt: customTimestamptz("_created_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Creator (auto-filled, do not modify)
  createdBy: userProfile("_created_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
  // System field: Update time (auto-filled, do not modify)
  updatedAt: customTimestamptz("_updated_at", { precision: 3 }).notNull().default(sql`CURRENT_TIMESTAMP`),
  // System field: Updater (auto-filled, do not modify)
  updatedBy: userProfile("_updated_by").default(sql`CASE
    WHEN (current_setting('app.user_id'::text, true) = ''::text) THEN NULL`),
}, (table) => [
  uniqueIndex("idx_product_slug").on(table.slug),
  index("idx_product_category").on(table.category),
  index("idx_product_featured").on(table.featured),
]);

// table aliases
export const adminSessionTable = adminSession;
export const adminUserTable = adminUser;
export const analyticsEventTable = analyticsEvent;
export const analyticsVisitorTable = analyticsVisitor;
export const contactMessageTable = contactMessage;
export const orderEventTable = orderEvent;
export const orderItemTable = orderItem;
export const paymentTable = payment;
export const productTable = product;
export const shipmentTable = shipment;
export const shopOrderTable = shopOrder;
export const sourceSurveyTable = sourceSurvey;
