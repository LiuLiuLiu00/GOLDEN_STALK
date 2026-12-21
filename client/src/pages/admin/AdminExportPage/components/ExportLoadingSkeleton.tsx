import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const ExportLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {Array.from({ length: 4 }).map((_, index) => (
        <Skeleton key={index} className="h-[100px] w-full rounded-xl" />
      ))}
    </div>
    <div className="grid gap-5 xl:grid-cols-2">
      <div className="rounded-xl border border-card-border bg-card p-5">
        <Skeleton className="h-5 w-28" />
        <Skeleton className="mt-2 h-3.5 w-64 max-w-full" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton key={index} className="h-9 w-full" />
          ))}
        </div>
      </div>
      <div className="rounded-xl border border-card-border bg-card p-5">
        <Skeleton className="h-5 w-32" />
        <div className="mt-4 space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
    <div className="rounded-xl border border-card-border bg-card p-5">
      <Skeleton className="h-5 w-28" />
      <Skeleton className="mt-2 h-3.5 w-52" />
      <div className="mt-4 space-y-2.5">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-full" />
        ))}
      </div>
    </div>
  </div>
);

export default ExportLoadingSkeleton;
