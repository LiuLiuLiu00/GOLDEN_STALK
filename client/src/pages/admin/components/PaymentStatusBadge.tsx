import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { PaymentStatus } from '@shared/api.interface';

const PAYMENT_STATUS_LABELS_ZH: Record<PaymentStatus, string> = {
  paid: '已付款',
  unpaid: '未付款',
  refunded: '已退款',
};

const PAYMENT_STATUS_STYLES: Record<PaymentStatus, string> = {
  paid: 'border-status-paid/30 bg-status-paid/12 text-status-paid',
  unpaid: 'border-status-pending/30 bg-status-pending/12 text-status-pending',
  refunded: 'border-status-cancelled/30 bg-status-cancelled/12 text-status-cancelled',
};

interface PaymentStatusBadgeProps {
  status: PaymentStatus;
  className?: string;
}

const PaymentStatusBadge: React.FC<PaymentStatusBadgeProps> = ({ status, className }) => {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'border px-2.5 py-1 text-[11px] font-medium',
        PAYMENT_STATUS_STYLES[status],
        className,
      )}
    >
      {PAYMENT_STATUS_LABELS_ZH[status]}
    </Badge>
  );
};

export default PaymentStatusBadge;
