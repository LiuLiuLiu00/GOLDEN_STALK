import React from 'react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { MESSAGE_STATUS_LABELS_ZH, type MessageStatus } from '@shared/api.interface';

const MESSAGE_STATUS_STYLES: Record<MessageStatus, string> = {
  new: 'border-warning/30 bg-warning/12 text-warning',
  read: 'border-info/30 bg-info/12 text-info',
  replied: 'border-success/30 bg-success/12 text-success',
  archived: 'border-border bg-muted text-muted-foreground',
};

interface MessageStatusBadgeProps {
  status: MessageStatus;
  className?: string;
}

const MessageStatusBadge: React.FC<MessageStatusBadgeProps> = ({ status, className }) => {
  return (
    <Badge
      variant="secondary"
      className={cn(
        'border px-2.5 py-1 text-[11px] font-medium',
        MESSAGE_STATUS_STYLES[status],
        className,
      )}
    >
      {MESSAGE_STATUS_LABELS_ZH[status]}
    </Badge>
  );
};

export default MessageStatusBadge;
