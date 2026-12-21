import React from 'react';
import {
  ORDER_STATUS_LABELS,
  ORDER_STATUS_LABELS_ZH,
  type OrderStatus,
} from '@shared/api.interface';
import { cn } from '@/lib/utils';

const STATUS_STYLES: Record<OrderStatus, string> = {
  pending_payment: 'border-status-pending/30 bg-status-pending/12 text-status-pending',
  paid: 'border-status-paid/30 bg-status-paid/12 text-status-paid',
  processing: 'border-wheat-deep/35 bg-wheat/20 text-wheat-deep',
  shipped: 'border-status-shipped/30 bg-status-shipped/12 text-status-shipped',
  delivered: 'border-status-delivered/30 bg-status-delivered/12 text-status-delivered',
  cancelled: 'border-status-cancelled/30 bg-status-cancelled/12 text-status-cancelled',
};

interface OrderStatusBadgeProps {
  status: OrderStatus;
  locale?: 'en' | 'zh';
  className?: string;
}

const OrderStatusBadge: React.FC<OrderStatusBadgeProps> = ({
  status,
  locale = 'en',
  className,
}) => {
  const label = locale === 'zh' ? ORDER_STATUS_LABELS_ZH[status] : ORDER_STATUS_LABELS[status];
  return (
    <span
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-medium',
        STATUS_STYLES[status],
        className,
      )}
    >
      {label}
    </span>
  );
};

export default OrderStatusBadge;
