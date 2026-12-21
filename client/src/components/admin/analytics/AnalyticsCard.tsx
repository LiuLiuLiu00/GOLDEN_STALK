import React from 'react';
import { cn } from '@/lib/utils';

interface AnalyticsCardProps {
  title: string;
  hint?: string;
  action?: React.ReactNode;
  className?: string;
  contentClassName?: string;
  children: React.ReactNode;
}

const AnalyticsCard: React.FC<AnalyticsCardProps> = ({
  title,
  hint,
  action,
  className,
  contentClassName,
  children,
}) => {
  return (
    <section className={cn('min-w-0 rounded-xl border border-card-border bg-card', className)}>
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-3.5">
        <div className="min-w-0">
          <h2 className="text-sm font-medium text-foreground">{title}</h2>
          {hint ? (
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{hint}</p>
          ) : null}
        </div>
        {action ? <div className="flex shrink-0 items-center gap-2">{action}</div> : null}
      </header>
      <div className={cn('p-5', contentClassName)}>{children}</div>
    </section>
  );
};

export default AnalyticsCard;
