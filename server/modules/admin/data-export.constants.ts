export interface ExportTableDefinition {
  tableName: string;
  label: string;
  description: string;
}

export const EXPORT_TABLE_DEFINITIONS: ExportTableDefinition[] = [
  {
    tableName: 'product',
    label: '商品',
    description: '商品资料、价格、版数、图片与库存',
  },
  {
    tableName: 'shop_order',
    label: '订单与顾客',
    description: '订单状态、顾客姓名、邮箱与收货地址',
  },
  {
    tableName: 'order_item',
    label: '订单商品明细',
    description: '每笔订单的商品、单价、数量与小计',
  },
  {
    tableName: 'payment',
    label: '支付记录',
    description: '支付状态、金额、卡品牌与交易参考号',
  },
  {
    tableName: 'shipment',
    label: '发货记录',
    description: '承运商、运单号与签收状态',
  },
  {
    tableName: 'order_event',
    label: '订单状态流水',
    description: '订单处理、发货、签收等状态时间线',
  },
  {
    tableName: 'analytics_event',
    label: '访问事件',
    description: '浏览、加购、结算、下单与支付埋点',
  },
  {
    tableName: 'analytics_visitor',
    label: '访客记录',
    description: '访客首次来源、设备、国家与访问次数',
  },
  {
    tableName: 'source_survey',
    label: '来源问卷',
    description: '顾客首次来源问卷回答',
  },
  {
    tableName: 'contact_message',
    label: '联系留言',
    description: '联系表单留言、处理状态与内部备注',
  },
  {
    tableName: 'admin_user',
    label: '管理员账号',
    description: '后台管理员邮箱、姓名与密码哈希',
  },
  {
    tableName: 'admin_session',
    label: '管理员会话',
    description: '后台管理员登录会话与过期时间',
  },
];

export const DATA_INSERT_ORDER: string[] = [
  'admin_user',
  'product',
  'shop_order',
  'admin_session',
  'order_item',
  'payment',
  'shipment',
  'order_event',
  'analytics_visitor',
  'analytics_event',
  'source_survey',
  'contact_message',
];
