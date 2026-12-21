import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';

const SKELETON_CARDS: number[] = [0, 1, 2, 3, 4, 5];

const ProductGridSkeleton: React.FC = () => {
  return (
    <div
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
      aria-busy="true"
      aria-label="Loading the collection"
    >
      {SKELETON_CARDS.map((item: number) => (
        <div key={item} className="flex min-w-0 flex-col">
          <Skeleton className="aspect-[4/5] w-full rounded-lg bg-muted" />
          <div className="mt-4 flex items-start justify-between gap-3">
            <div className="min-w-0 flex-1 space-y-2">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-5 w-4/5" />
              <Skeleton className="h-3 w-2/3" />
            </div>
            <div className="flex shrink-0 flex-col items-end gap-2">
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-8 w-16 rounded-full" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ProductGridSkeleton;
