import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const AnalyticsLoadingSkeleton: React.FC = () => {
  return (
    <div className="space-y-5" aria-hidden="true">
      <div className="grid gap-5 xl:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="rounded-xl border border-card-border bg-card p-5">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="mt-2 h-3 w-40" />
          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-[84px] w-full rounded-lg" />
            ))}
          </div>
          <Skeleton className="mt-4 h-[340px] w-full rounded-lg" />
          <div className="mt-4 flex items-center justify-between gap-2 border-t border-border pt-3">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="h-8 w-28" />
          </div>
        </div>
        <div className="rounded-xl border border-card-border bg-card p-5">
          <div className="flex items-center justify-between gap-2">
            <Skeleton className="h-5 w-40" />
            <Skeleton className="h-3 w-10" />
          </div>
          <Skeleton className="mt-4 h-8 w-24" />
          <Skeleton className="mt-4 h-3 w-28" />
          <Skeleton className="mt-2 h-16 w-full" />
          <div className="mt-4 space-y-2.5 border-t border-border pt-4">
            {Array.from({ length: 5 }).map((_, index) => (
              <Skeleton key={index} className="h-6 w-full" />
            ))}
          </div>
          <Skeleton className="mt-4 h-8 w-full" />
        </div>
      </div>

      <div className="rounded-xl border border-card-border bg-card p-5">
        <Skeleton className="h-5 w-24" />
        <Skeleton className="mt-2 h-3 w-44" />
        <div className="mt-4 space-y-3.5">
          {Array.from({ length: 5 }).map((_, index) => (
            <Skeleton key={index} className="h-8 w-full" />
          ))}
        </div>
      </div>

      <div className="space-y-5">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="rounded-xl border border-card-border bg-card p-5">
              <Skeleton className="h-5 w-20" />
              <div className="mt-4 space-y-3">
                {Array.from({ length: 5 }).map((__, rowIndex) => (
                  <Skeleton key={rowIndex} className="h-8 w-full" />
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="grid gap-5 xl:grid-cols-2">
          {Array.from({ length: 2 }).map((_, index) => (
            <div key={index} className="rounded-xl border border-card-border bg-card p-5">
              <Skeleton className="h-5 w-24" />
              <Skeleton className="mt-4 h-[380px] w-full rounded-lg" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default AnalyticsLoadingSkeleton;
