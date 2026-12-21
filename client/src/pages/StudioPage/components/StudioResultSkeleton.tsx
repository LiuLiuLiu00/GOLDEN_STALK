import React from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { getAspectOption, type StudioAspect } from '@/lib/studio-provider';

interface StudioResultSkeletonProps {
  aspect: StudioAspect;
}

const StudioResultSkeleton: React.FC<StudioResultSkeletonProps> = ({ aspect }) => {
  const aspectOption = getAspectOption(aspect);

  return (
    <div className="flex h-full flex-col rounded-lg border border-border bg-card p-3 sm:p-4" aria-hidden="true">
      <div className="rounded-md bg-gallery p-2 sm:p-2.5">
        <Skeleton
          className={cn('w-full rounded-sm bg-gallery-foreground/15', aspectOption.frameClass)}
        />
      </div>
      <div className="mt-4 space-y-2.5 px-1">
        <div className="flex items-center justify-between gap-2">
          <Skeleton className="h-5 w-2/3" />
          <Skeleton className="h-5 w-16 rounded-full" />
        </div>
        <Skeleton className="h-3.5 w-full" />
        <Skeleton className="h-3.5 w-5/6" />
        <Skeleton className="mt-3 h-10 w-full" />
        <Skeleton className="h-3.5 w-32" />
      </div>
    </div>
  );
};

export default StudioResultSkeleton;
