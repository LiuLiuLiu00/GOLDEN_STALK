import React from 'react';
import { Inbox, type LucideIcon } from 'lucide-react';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { cn } from '@/lib/utils';

interface AnalyticsEmptyStateProps {
  title: string;
  description: string;
  icon?: LucideIcon;
  className?: string;
}

const AnalyticsEmptyState: React.FC<AnalyticsEmptyStateProps> = ({
  title,
  description,
  icon,
  className,
}) => {
  const Icon: LucideIcon = icon ?? Inbox;
  return (
    <Empty className={cn('border-0 p-6 md:p-8', className)}>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <Icon className="size-5" />
        </EmptyMedia>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  );
};

export default AnalyticsEmptyState;
