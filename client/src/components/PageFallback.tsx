import React from 'react';
import { Skeleton } from '@client/src/components/ui/skeleton';

const PageFallback: React.FC = () => {
  return (
    <div className="mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 lg:px-12">
      <Skeleton className="mb-4 h-3 w-28" />
      <Skeleton className="mb-3 h-12 w-2/3 max-w-xl" />
      <Skeleton className="mb-10 h-4 w-full max-w-lg" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, index) => (
          <div key={index} className="space-y-3">
            <Skeleton className="aspect-[4/5] w-full rounded-lg" />
            <Skeleton className="h-4 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        ))}
      </div>
    </div>
  );
};

export default PageFallback;
