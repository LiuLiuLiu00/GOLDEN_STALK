export const ORDER_STATUSES = [
  'pending_payment',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];
export const isOrderStatus = (value: string): value is OrderStatus =>
  (ORDER_STATUSES as readonly string[]).includes(value);
export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  pending_payment: 'Awaiting payment',
  paid: 'Paid',
  processing: 'Preparing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
};
export const ORDER_STATUS_LABELS_ZH: Record<OrderStatus, string> = {
  pending_payment: '待付款',
  paid: '已付款 · 待发货',
  processing: '备货中',
  shipped: '已发货',
  delivered: '已签收',
  cancelled: '已取消',
};

export const PAYMENT_STATUSES = ['unpaid', 'paid', 'refunded'] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];
export const isPaymentStatus = (value: string): value is PaymentStatus =>
  (PAYMENT_STATUSES as readonly string[]).includes(value);

export const FULFILLMENT_STATUSES = ['unfulfilled', 'processing', 'shipped', 'delivered'] as const;
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];
export const isFulfillmentStatus = (value: string): value is FulfillmentStatus =>
  (FULFILLMENT_STATUSES as readonly string[]).includes(value);
export const FULFILLMENT_STATUS_LABELS: Record<FulfillmentStatus, string> = {
  unfulfilled: 'Not shipped',
  processing: 'Preparing',
  shipped: 'Shipped',
  delivered: 'Delivered',
};
export const FULFILLMENT_STATUS_LABELS_ZH: Record<FulfillmentStatus, string> = {
  unfulfilled: '未发货',
  processing: '备货中',
  shipped: '已发货',
  delivered: '已签收',
};

export const SHIPMENT_STATUSES = ['label_created', 'in_transit', 'delivered'] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];
export const isShipmentStatus = (value: string): value is ShipmentStatus =>
  (SHIPMENT_STATUSES as readonly string[]).includes(value);
export const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  label_created: 'Label created',
  in_transit: 'In transit',
  delivered: 'Delivered',
};
export const SHIPMENT_STATUS_LABELS_ZH: Record<ShipmentStatus, string> = {
  label_created: '已创建运单',
  in_transit: '运输中',
  delivered: '已签收',
};

export const PRODUCT_CATEGORIES = ['birds', 'flora', 'animals', 'landscape', 'abstract'] as const;
export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];
export const isProductCategory = (value: string): value is ProductCategory =>
  (PRODUCT_CATEGORIES as readonly string[]).includes(value);
export const PRODUCT_CATEGORY_LABELS: Record<ProductCategory, string> = {
  birds: 'Birds & Cranes',
  flora: 'Flora',
  animals: 'Animals',
  landscape: 'Landscape',
  abstract: 'Abstract',
};

export const PRODUCT_SORTS = ['featured', 'price_asc', 'price_desc', 'newest'] as const;
export type ProductSort = (typeof PRODUCT_SORTS)[number];

export const CARRIERS = ['DHL Express', 'FedEx', 'UPS', 'EMS'] as const;
export type Carrier = (typeof CARRIERS)[number];

export interface Product {
  id: string;
  slug: string;
  name: string;
  subtitle: string;
  description: string;
  story: string;
  category: ProductCategory;
  priceCents: number;
  compareAtCents: number | null;
  currency: string;
  imageUrl: string;
  dimensions: string;
  edition: string;
  craftTime: string;
  materials: string;
  badge: string | null;
  stock: number;
  featured: boolean;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
}

export interface ProductListResponse {
  items: Product[];
  total: number;
}

export interface ProductDetailResponse {
  product: Product;
  related: Product[];
}

export interface ShippingAddress {
  line1: string;
  line2?: string;
  city: string;
  region: string;
  postalCode: string;
  country: string;
}

export interface CustomerInfo {
  fullName: string;
  email: string;
  phone?: string;
}

export interface CreateOrderItemInput {
  productId: string;
  quantity: number;
}

export interface CreateOrderRequest {
  items: CreateOrderItemInput[];
  customer: CustomerInfo;
  shippingAddress: ShippingAddress;
  note?: string;
}

export interface CreateOrderResponse {
  orderNumber: string;
  totalCents: number;
  currency: string;
  status: OrderStatus;
}

export interface PayOrderRequest {
  email: string;
  cardNumber: string;
  cardholderName: string;
  expiry: string;
  cvc: string;
}

export interface OrderItem {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  imageUrl: string;
  unitPriceCents: number;
  quantity: number;
  lineTotalCents: number;
}

export interface PaymentInfo {
  id: string;
  amountCents: number;
  currency: string;
  status: string;
  method: string;
  transactionRef: string;
  cardBrand: string;
  cardLast4: string;
  createdAt: string;
}

export interface ShipmentInfo {
  id: string;
  carrier: string;
  trackingNumber: string;
  status: ShipmentStatus;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
}

export interface OrderEvent {
  id: string;
  eventType: string;
  title: string;
  detail: string | null;
  createdAt: string;
}

export interface OrderDetail {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  shippingAddress: ShippingAddress;
  subtotalCents: number;
  shippingCents: number;
  totalCents: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  notes: string | null;
  isDemo: boolean;
  trackingNumber: string | null;
  carrier: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  items: OrderItem[];
  payment: PaymentInfo | null;
  shipment: ShipmentInfo | null;
  events: OrderEvent[];
}

export interface PayOrderResponse {
  order: OrderDetail;
  payment: PaymentInfo;
}

export const FREE_SHIPPING_THRESHOLD_CENTS = 50000;
export const STANDARD_SHIPPING_CENTS = 2800;

export function calculateShippingCents(subtotalCents: number): number {
  return subtotalCents >= FREE_SHIPPING_THRESHOLD_CENTS ? 0 : STANDARD_SHIPPING_CENTS;
}

export function formatUsd(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(cents / 100);
}

export function formatUsdExact(cents: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export interface AdminLoginRequest {
  email: string;
  password: string;
}

export interface AdminProfile {
  email: string;
  name: string;
}

export interface AdminLoginResponse {
  token: string;
  admin: AdminProfile;
}

export interface AdminOrderSummary {
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  totalCents: number;
  currency: string;
  status: OrderStatus;
  paymentStatus: PaymentStatus;
  fulfillmentStatus: FulfillmentStatus;
  createdAt: string;
  isDemo: boolean;
  itemCount: number;
}

export interface AdminOrderListResponse {
  items: AdminOrderSummary[];
  total: number;
  counts: Record<OrderStatus | 'all', number>;
}

export interface AdminOrderDetailResponse {
  order: OrderDetail;
}

export interface AdminOverviewResponse {
  totalRevenueCents: number;
  totalOrders: number;
  pendingPayment: number;
  awaitingShipment: number;
  inTransit: number;
  delivered: number;
  productCount: number;
  lowStock: Product[];
  recentOrders: AdminOrderSummary[];
}

export interface AdminExportTable {
  tableName: string;
  label: string;
  description: string;
  rowCount: number;
  columnCount: number;
  sizeBytes: number;
}

export interface AdminExportSummaryResponse {
  generatedAt: string;
  archiveFileName: string;
  tables: AdminExportTable[];
  totalTables: number;
  totalRows: number;
  totalSizeBytes: number;
}

export interface ShipOrderRequest {
  carrier: Carrier;
  trackingNumber: string;
}

export interface UpdateProductRequest {
  stock?: number;
  isActive?: boolean;
  priceCents?: number;
  featured?: boolean;
}

export interface ConciergeMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface ConciergeChatRequest {
  message: string;
  history?: ConciergeMessage[];
}

export interface ConciergeChatResponse {
  reply: string;
  source: 'knowledge' | 'external';
  suggestions: string[];
}

export const ANALYTICS_RANGES = [7, 14, 28, 90, 180] as const;
export type AnalyticsRangeDays = (typeof ANALYTICS_RANGES)[number];

export const ANALYTICS_METRICS = [
  'newVisitors',
  'activeVisitors',
  'pageViews',
  'events',
] as const;
export type AnalyticsMetricKey = (typeof ANALYTICS_METRICS)[number];
export const ANALYTICS_METRIC_LABELS: Record<AnalyticsMetricKey, string> = {
  newVisitors: 'New visitors',
  activeVisitors: 'Active visitors',
  pageViews: 'Page views',
  events: 'Events',
};
export const ANALYTICS_METRIC_LABELS_ZH: Record<AnalyticsMetricKey, string> = {
  newVisitors: '新访客数',
  activeVisitors: '活跃访客',
  pageViews: '浏览次数',
  events: '事件数',
};

export const ANALYTICS_EVENT_TYPES = [
  'page_view',
  'product_view',
  'add_to_cart',
  'begin_checkout',
  'order_created',
  'payment_completed',
  'product_purchased',
  'contact_submit',
  'studio_generate',
  'concierge_open',
] as const;
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[number];
export const isAnalyticsEventType = (value: string): value is AnalyticsEventType =>
  (ANALYTICS_EVENT_TYPES as readonly string[]).includes(value);
export const ANALYTICS_EVENT_LABELS: Record<AnalyticsEventType, string> = {
  page_view: 'Page view',
  product_view: 'Product view',
  add_to_cart: 'Add to cart',
  begin_checkout: 'Begin checkout',
  order_created: 'Order created',
  payment_completed: 'Payment completed',
  product_purchased: 'Product purchased',
  contact_submit: 'Contact submit',
  studio_generate: 'Studio generate',
  concierge_open: 'Concierge open',
};
export const ANALYTICS_EVENT_LABELS_ZH: Record<AnalyticsEventType, string> = {
  page_view: '页面浏览',
  product_view: '商品浏览',
  add_to_cart: '加入购物车',
  begin_checkout: '开始结算',
  order_created: '创建订单',
  payment_completed: '支付完成',
  product_purchased: '商品成交',
  contact_submit: '提交留言',
  studio_generate: '生成预览',
  concierge_open: '打开客服',
};

export const TRAFFIC_CHANNELS = [
  'organic_search',
  'paid_search',
  'social',
  'ai_assistant',
  'email',
  'referral',
  'direct',
] as const;
export type TrafficChannel = (typeof TRAFFIC_CHANNELS)[number];
export const isTrafficChannel = (value: string): value is TrafficChannel =>
  (TRAFFIC_CHANNELS as readonly string[]).includes(value);
export const TRAFFIC_CHANNEL_LABELS: Record<TrafficChannel, string> = {
  organic_search: 'Organic search',
  paid_search: 'Paid search',
  social: 'Social',
  ai_assistant: 'AI assistant',
  email: 'Email',
  referral: 'Referral',
  direct: 'Direct',
};
export const TRAFFIC_CHANNEL_LABELS_ZH: Record<TrafficChannel, string> = {
  organic_search: '自然搜索',
  paid_search: '付费搜索',
  social: '社交媒体',
  ai_assistant: 'AI 助手',
  email: '邮件',
  referral: '外部引荐',
  direct: '直接访问',
};

export const DEVICE_TYPES = ['desktop', 'mobile', 'tablet'] as const;
export type DeviceType = (typeof DEVICE_TYPES)[number];
export const DEVICE_TYPE_LABELS: Record<DeviceType, string> = {
  desktop: 'Desktop',
  mobile: 'Mobile',
  tablet: 'Tablet',
};
export const DEVICE_TYPE_LABELS_ZH: Record<DeviceType, string> = {
  desktop: '桌面端',
  mobile: '移动端',
  tablet: '平板',
};

export const SURVEY_SOURCES = [
  'xiaohongshu',
  'douyin',
  'youtube',
  'email',
  'search',
  'social',
  'friend',
  'gallery',
  'ai',
  'other',
] as const;
export type SurveySource = (typeof SURVEY_SOURCES)[number];
export const isSurveySource = (value: string): value is SurveySource =>
  (SURVEY_SOURCES as readonly string[]).includes(value);
export const SURVEY_SOURCE_LABELS: Record<SurveySource, string> = {
  xiaohongshu: 'Xiaohongshu (RED)',
  douyin: 'Douyin',
  youtube: 'YouTube',
  email: 'Email',
  search: 'Search engine',
  social: 'Social media',
  friend: 'Friend or referral',
  gallery: 'Gallery or exhibition',
  ai: 'AI assistant',
  other: 'Other',
};
export const SURVEY_SOURCE_LABELS_ZH: Record<SurveySource, string> = {
  xiaohongshu: '小红书',
  douyin: '抖音',
  youtube: 'YouTube',
  email: '邮件',
  search: '搜索引擎',
  social: '社交媒体',
  friend: '朋友或口碑',
  gallery: '画廊或展览',
  ai: 'AI 助手',
  other: '其他渠道',
};

export const CONTACT_EMAIL = 'hello@goldenstalk.art';

export const CONTACT_TOPICS = ['general', 'commission', 'order', 'press', 'other'] as const;
export type ContactTopic = (typeof CONTACT_TOPICS)[number];
export const isContactTopic = (value: string): value is ContactTopic =>
  (CONTACT_TOPICS as readonly string[]).includes(value);
export const CONTACT_TOPIC_LABELS: Record<ContactTopic, string> = {
  general: 'General enquiry',
  commission: 'Commission request',
  order: 'Order support',
  press: 'Press & collaboration',
  other: 'Something else',
};
export const CONTACT_TOPIC_LABELS_ZH: Record<ContactTopic, string> = {
  general: '一般咨询',
  commission: '定制咨询',
  order: '订单支持',
  press: '媒体与合作',
  other: '其他',
};

export const MESSAGE_STATUSES = ['new', 'read', 'replied', 'archived'] as const;
export type MessageStatus = (typeof MESSAGE_STATUSES)[number];
export const isMessageStatus = (value: string): value is MessageStatus =>
  (MESSAGE_STATUSES as readonly string[]).includes(value);
export const MESSAGE_STATUS_LABELS: Record<MessageStatus, string> = {
  new: 'New',
  read: 'Read',
  replied: 'Replied',
  archived: 'Archived',
};
export const MESSAGE_STATUS_LABELS_ZH: Record<MessageStatus, string> = {
  new: '待处理',
  read: '已读',
  replied: '已回复',
  archived: '已归档',
};

export interface AnalyticsEventRequest {
  visitorId: string;
  sessionId: string;
  eventType: AnalyticsEventType;
  pagePath: string;
  pageTitle?: string;
  referrer?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  viewportWidth?: number;
  timezone?: string;
  locale?: string;
  productId?: string;
  productSlug?: string;
  productName?: string;
  valueCents?: number;
  currency?: string;
  orderNumber?: string;
  metadata?: Record<string, string | number | boolean>;
}

export interface AnalyticsEventResponse {
  success: boolean;
}

export interface SourceSurveyRequest {
  visitorId: string;
  sourceKey: SurveySource;
  detail?: string;
}

export interface SourceSurveyResponse {
  success: boolean;
}

export interface ContactMessageRequest {
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  pagePath?: string;
  visitorId?: string;
}

export interface ContactMessageResponse {
  success: boolean;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  topic: ContactTopic;
  message: string;
  status: MessageStatus;
  adminNote: string | null;
  visitorId: string | null;
  pagePath: string | null;
  isDemo: boolean;
  repliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminMessageListResponse {
  items: ContactMessage[];
  total: number;
  counts: Record<MessageStatus | 'all', number>;
}

export interface UpdateContactMessageRequest {
  status?: MessageStatus;
  adminNote?: string;
}

export interface AnalyticsMetricTotals {
  newVisitors: number;
  activeVisitors: number;
  pageViews: number;
  events: number;
}

export interface AnalyticsTrendPoint {
  date: string;
  label: string;
  current: AnalyticsMetricTotals;
  previous: AnalyticsMetricTotals;
}

export interface AnalyticsChannelRow {
  channel: string;
  label: string;
  visitors: number;
  sessions: number;
  pageViews: number;
  share: number;
}

export interface AnalyticsCountryRow {
  country: string;
  visitors: number;
  sessions: number;
  share: number;
}

export interface AnalyticsDeviceRow {
  deviceType: string;
  label: string;
  visitors: number;
  pageViews: number;
  share: number;
}

export interface AnalyticsTopPageRow {
  path: string;
  title: string;
  pageViews: number;
  visitors: number;
}

export interface AnalyticsProductRow {
  slug: string;
  name: string;
  views: number;
  addToCart: number;
  purchases: number;
}

export interface AnalyticsFunnelStage {
  key: string;
  label: string;
  count: number;
  rateFromPrevious: number | null;
}

export interface AnalyticsSurveyRow {
  sourceKey: SurveySource;
  label: string;
  count: number;
  share: number;
}

export interface AnalyticsRealtimeMinute {
  minute: string;
  label: string;
  users: number;
}

export interface AnalyticsRecentEvent {
  id: string;
  eventType: AnalyticsEventType;
  label: string;
  pagePath: string;
  pageTitle: string | null;
  country: string;
  deviceType: string;
  sourceChannel: string;
  sourceLabel: string;
  productName: string | null;
  occurredAt: string;
}

export interface AdminAnalyticsResponse {
  rangeDays: number;
  from: string;
  to: string;
  generatedAt: string;
  hasDemoData: boolean;
  summary: {
    current: AnalyticsMetricTotals;
    previous: AnalyticsMetricTotals;
    deltas: Record<AnalyticsMetricKey, number | null>;
    sessions: number;
    previousSessions: number;
  };
  trend: AnalyticsTrendPoint[];
  channels: AnalyticsChannelRow[];
  countries: AnalyticsCountryRow[];
  devices: AnalyticsDeviceRow[];
  topPages: AnalyticsTopPageRow[];
  products: AnalyticsProductRow[];
  funnel: AnalyticsFunnelStage[];
  survey: AnalyticsSurveyRow[];
  surveyTotal: number;
  realtime: {
    activeUsers30m: number;
    perMinute: AnalyticsRealtimeMinute[];
    recentEvents: AnalyticsRecentEvent[];
  };
}
