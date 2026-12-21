import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const SPEC_PLACEHOLDERS: number[] = [0, 1, 2, 3];

const ProductDetailSkeleton: React.FC = () => {
  return (
    <div
      className="mx-auto w-full max-w-[1280px] px-5 py-10 sm:px-8 lg:px-12 lg:py-16"
      aria-busy="true"
      aria-label="Loading work details"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
        <div className="min-w-0 rounded-lg bg-muted p-4 sm:p-7">
          <Skeleton className="aspect-[4/5] w-full rounded-sm bg-accent" />
          <div className="mt-4 flex items-center justify-between gap-4">
            <Skeleton className="h-12 w-44 rounded-md" />
            <Skeleton className="h-3 w-24" />
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          <Skeleton className="h-3 w-44" />
          <div className="space-y-3">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-11 w-4/5" />
            <Skeleton className="h-4 w-3/5" />
          </div>
          <Skeleton className="h-9 w-32" />
          <div className="space-y-2">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-11/12" />
            <Skeleton className="h-4 w-2/3" />
          </div>
          <div className="grid grid-cols-2 gap-4 border-y border-border/70 py-5">
            {SPEC_PLACEHOLDERS.map((item: number) => (
              <div key={item} className="space-y-2">
                <Skeleton className="h-2.5 w-20" />
                <Skeleton className="h-4 w-28" />
              </div>
            ))}
          </div>
          <div className="flex flex-wrap items-end gap-3">
            <div className="w-32 space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-9 w-full rounded-md" />
            </div>
            <Skeleton className="h-10 flex-1 rounded-full" />
          </div>
          <Skeleton className="h-10 w-full rounded-full" />
          <div className="flex flex-wrap gap-4">
            <Skeleton className="h-3 w-36" />
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-3 w-40" />
          </div>
        </div>
      </div>

      <div className="mt-14 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <Skeleton className="aspect-[4/3] w-full rounded-lg bg-muted sm:aspect-[16/10]" />
        <Skeleton className="h-80 w-full rounded-lg bg-muted" />
      </div>
    </div>
  );
};

export default ProductDetailSkeleton;
