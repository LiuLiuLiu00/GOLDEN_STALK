import React from 'react';
import { Link } from 'react-router-dom';
import type { UseQueryResult } from '@tanstack/react-query';
import { ArrowRight, Frame, RotateCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import ProductCard from '@client/src/components/store/ProductCard';
import type { Product, ProductListResponse } from '@shared/api.interface';

interface SelectedWorksProps {
  query: UseQueryResult<ProductListResponse, Error>;
  works: Product[];
}

interface ApiErrorShape {
  response?: {
    data?: {
      error?: {
        message?: string;
        fieldErrors?: Record<string, string[]>;
      };
    };
  };
}

function isApiErrorShape(value: unknown): value is ApiErrorShape {
  return typeof value === 'object' && value !== null && 'response' in value;
}

function resolveErrorMessage(error: unknown): string {
  if (isApiErrorShape(error)) {
    const apiError = error.response?.data?.error;
    if (apiError?.message) return apiError.message;
    const fieldErrors = apiError?.fieldErrors;
    if (fieldErrors) {
      const firstKey = Object.keys(fieldErrors)[0];
      const firstMessage = firstKey ? fieldErrors[firstKey]?.[0] : undefined;
      if (firstMessage) return firstMessage;
    }
  }
  return 'We could not reach the atelier just now. Please try again.';
}

const SKELETON_SLOTS: number[] = [0, 1, 2, 3];

const SelectedWorks: React.FC<SelectedWorksProps> = ({ query, works }) => {
  const handleRetry = (): void => {
    void query.refetch();
  };

  return (
    <section className="bg-background py-16 sm:py-24 lg:py-28" aria-labelledby="selected-works-title">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
              <span className="h-px w-6 bg-wheat" aria-hidden="true" />
              Selected works
            </p>
            <h2
              id="selected-works-title"
              className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
            >
              Works from the atelier wall
            </h2>
            <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
              Original wheat-straw paintings, hand-inlaid in Kaifeng and released in small numbered
              editions.
            </p>
          </div>
          <Link
            to="/shop"
            className="group inline-flex shrink-0 items-center gap-2 text-sm font-medium text-foreground transition-colors hover:text-primary"
          >
            View all works
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>

        <div className="mt-10 sm:mt-12">
          {query.isLoading ? (
            <div aria-busy="true">
              <span className="sr-only">Loading selected works</span>
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
                {SKELETON_SLOTS.map((slot: number) => (
                  <div key={slot} className="flex flex-col" aria-hidden="true">
                    <div className="rounded-lg bg-gallery p-2.5 sm:p-3">
                      <Skeleton className="aspect-[4/5] w-full rounded-sm bg-gallery-foreground/15" />
                    </div>
                    <div className="mt-4 space-y-2.5">
                      <Skeleton className="h-2.5 w-20" />
                      <Skeleton className="h-5 w-2/3" />
                      <Skeleton className="h-2.5 w-1/2" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : query.isError ? (
            <div
              role="alert"
              className="flex flex-col items-start gap-4 rounded-lg border border-destructive/30 bg-card p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6"
            >
              <div>
                <p className="font-display text-xl font-medium text-foreground">
                  The wall is briefly out of view
                </p>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {resolveErrorMessage(query.error)}
                </p>
              </div>
              <Button
                type="button"
                variant="outline"
                onClick={handleRetry}
                className="shrink-0 rounded-full"
              >
                <RotateCw className="size-4" />
                Try again
              </Button>
            </div>
          ) : works.length === 0 ? (
            <Empty className="border border-border bg-card/60">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Frame />
                </EmptyMedia>
                <EmptyTitle>No works are on view right now</EmptyTitle>
                <EmptyDescription>
                  The next editions are being finished at the atelier. Browse the full collection
                  in the meantime.
                </EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button asChild variant="outline" className="rounded-full">
                  <Link to="/shop">Visit the shop</Link>
                </Button>
              </EmptyContent>
            </Empty>
          ) : (
            <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-8">
              {works.map((product: Product, index: number) => (
                <ProductCard key={product.id} product={product} index={index} priority={index === 0} />
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

export default SelectedWorks;
