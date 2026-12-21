import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const OrderSkeleton: React.FC = () => {
  return (
    <div aria-busy="true" aria-label="Loading order details">
      <div className="space-y-4">
        <Skeleton className="h-3 w-44" />
        <Skeleton className="h-10 w-full max-w-xl sm:h-12" />
        <div className="flex flex-wrap items-center gap-3">
          <Skeleton className="h-6 w-24 rounded-full" />
          <Skeleton className="h-4 w-36" />
          <Skeleton className="h-4 w-28" />
        </div>
      </div>

      <div className="mt-10 rounded-lg border border-border p-5 sm:p-6">
        <Skeleton className="h-3 w-32" />
        <div className="mt-5 grid gap-4 sm:grid-cols-5">
          {[0, 1, 2, 3, 4].map((index: number) => (
            <div key={index} className="flex items-center gap-3 sm:flex-col sm:items-start">
              <Skeleton className="size-6 shrink-0 rounded-full" />
              <Skeleton className="h-3.5 w-28" />
            </div>
          ))}
        </div>
        <div className="mt-7 space-y-4 border-t border-border pt-5">
          {[0, 1, 2].map((index: number) => (
            <div key={index} className="flex items-start gap-3">
              <Skeleton className="mt-1 size-2 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-3.5 w-40" />
                <Skeleton className="h-3 w-56" />
                <Skeleton className="h-3 w-28" />
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div>
          <Skeleton className="h-7 w-24" />
          <div className="mt-5 space-y-5 border-t border-border pt-5">
            {[0, 1].map((index: number) => (
              <div key={index} className="flex gap-4">
                <Skeleton className="h-24 w-20 shrink-0 rounded-md" />
                <div className="flex-1 space-y-2.5">
                  <Skeleton className="h-4 w-40" />
                  <Skeleton className="h-3 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-16" />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-lg border border-border p-5 sm:p-6">
          <Skeleton className="h-7 w-40" />
          <div className="mt-5 space-y-3">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-5 w-full" />
          </div>
          <div className="mt-6 space-y-3 border-t border-border pt-5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-44" />
            <Skeleton className="h-3 w-32" />
          </div>
          <div className="mt-6 space-y-3 border-t border-border pt-5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-4 w-48" />
            <Skeleton className="h-4 w-36" />
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderSkeleton;
