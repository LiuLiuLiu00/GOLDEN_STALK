import React, { useCallback, useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowRight, CircleAlert, RefreshCw, RotateCcw, Search } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import ProductCard from '@/components/store/ProductCard';
import ProductGridSkeleton from './components/ProductGridSkeleton';
import { useProducts } from '@/hooks/use-store';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import {
  PRODUCT_CATEGORIES,
  PRODUCT_CATEGORY_LABELS,
  isProductCategory,
  type Product,
  type ProductCategory,
  type ProductSort,
} from '@shared/api.interface';

interface SortOption {
  value: ProductSort;
  label: string;
}

const SORT_OPTIONS: SortOption[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest' },
];

function resolveSort(value: string | null): ProductSort {
  switch (value) {
    case 'price_asc':
      return 'price_asc';
    case 'price_desc':
      return 'price_desc';
    case 'newest':
      return 'newest';
    default:
      return 'featured';
  }
}

const ShopPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const rawCategory: string = searchParams.get('category') ?? '';
  const category: ProductCategory | undefined = isProductCategory(rawCategory)
    ? rawCategory
    : undefined;
  const q: string = (searchParams.get('q') ?? '').trim();
  const sort: ProductSort = resolveSort(searchParams.get('sort'));
  const [searchText, setSearchText] = useState<string>(q);

  const updateParams = useCallback(
    (updates: Record<string, string | null>, options?: { replace?: boolean }) => {
      setSearchParams(
        (previous: URLSearchParams): URLSearchParams => {
          const next = new URLSearchParams(previous);
          Object.entries(updates).forEach(([key, value]: [string, string | null]) => {
            if (value === null || value === '' || (key === 'sort' && value === 'featured')) {
              next.delete(key);
            } else {
              next.set(key, value);
            }
          });
          return next;
        },
        { replace: options?.replace ?? false },
      );
    },
    [setSearchParams],
  );

  useEffect(() => {
    setSearchText(q);
  }, [q]);

  useEffect(() => {
    const nextQuery = searchText.trim();
    if (nextQuery === q) return undefined;
    const timer = window.setTimeout(() => {
      updateParams({ q: nextQuery.length > 0 ? nextQuery : null }, { replace: true });
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchText, q, updateParams]);

  const { data, isLoading, isError, error, refetch, isFetching } = useProducts({
    category,
    sort,
    q: q.length > 0 ? q : undefined,
    limit: 48,
  });

  const products: Product[] = data?.items ?? [];
  const total: number = data?.total ?? 0;
  const hasActiveFilters: boolean = category !== undefined || q.length > 0;

  const handleCategorySelect = (nextCategory: ProductCategory | null) => {
    updateParams({ category: nextCategory });
  };

  const handleSortChange = (value: string) => {
    const nextSort: ProductSort = resolveSort(value);
    updateParams({ sort: nextSort === 'featured' ? null : nextSort });
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const nextQuery = searchText.trim();
    updateParams({ q: nextQuery.length > 0 ? nextQuery : null }, { replace: true });
  };

  const handleClearFilters = () => {
    setSearchText('');
    updateParams({ category: null, q: null, sort: null });
  };

  const buildEmptyDescription = (): string => {
    if (q.length > 0 && category !== undefined) {
      return `Nothing in ${PRODUCT_CATEGORY_LABELS[category]} matches “${q}”. Try a different search or explore every category.`;
    }
    if (q.length > 0) {
      return `Nothing in the collection matches “${q}”. Try a different search or explore every category.`;
    }
    if (category !== undefined) {
      return `There are no ${PRODUCT_CATEGORY_LABELS[category]} works on view right now. Clear the filter to see the full collection.`;
    }
    return 'There are no works on view right now. Please check back soon.';
  };

  const resultSummary: string = isLoading
    ? 'Loading works…'
    : isError
      ? 'Collection unavailable'
      : `${total} ${total === 1 ? 'work' : 'works'}${category !== undefined ? ` in ${PRODUCT_CATEGORY_LABELS[category]}` : ''}${q.length > 0 ? ` matching “${q}”` : ''}`;

  return (
    <div className="pb-16 sm:pb-24">
      {/* Editorial header */}
      <section className="border-b border-border/70">
        <div className="mx-auto w-full max-w-[1280px] px-5 pb-10 pt-12 sm:px-8 sm:pb-12 sm:pt-16 lg:px-12 lg:pb-14 lg:pt-20">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
                The Collection
              </p>
              <h1 className="font-display mt-3 text-4xl font-medium leading-[0.98] sm:text-6xl lg:text-7xl">
                Original works, one harvest at a time.
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground">
                Every piece is split, dyed, burnished and laid by hand from a single season of
                wheat straw — a quiet, luminous fragment of Henan heritage for a contemporary
                wall.
              </p>
            </div>
            <div className="hidden shrink-0 flex-col items-end gap-2 text-right lg:flex">
              <span className="h-px w-16 bg-wheat-deep" aria-hidden="true" />
              <p className="text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                Handmade in Kaifeng
              </p>
              <p className="tnum text-sm text-muted-foreground">Studio editions · 4:5 format</p>
            </div>
          </div>
        </div>
      </section>
      <div className="straw-rule" aria-hidden="true" />

      {/* Filters and grid */}
      <section className="mx-auto w-full max-w-[1280px] px-5 py-10 sm:px-8 sm:py-12 lg:px-12">
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="min-w-0">
              <p
                id="category-filter-label"
                className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
              >
                Category
              </p>
              <div
                className="mt-3 flex flex-wrap gap-2"
                role="group"
                aria-labelledby="category-filter-label"
              >
                <Button
                  type="button"
                  size="sm"
                  variant={category === undefined ? 'default' : 'outline'}
                  aria-pressed={category === undefined}
                  onClick={() => handleCategorySelect(null)}
                  className={cn(
                    'rounded-full',
                    category !== undefined &&
                      'border-border bg-card text-foreground shadow-none hover:border-primary/50 hover:bg-card',
                  )}
                >
                  All
                </Button>
                {PRODUCT_CATEGORIES.map((item: ProductCategory) => {
                  const isActive = category === item;
                  return (
                    <Button
                      key={item}
                      type="button"
                      size="sm"
                      variant={isActive ? 'default' : 'outline'}
                      aria-pressed={isActive}
                      onClick={() => handleCategorySelect(item)}
                      className={cn(
                        'rounded-full',
                        !isActive &&
                          'border-border bg-card text-foreground shadow-none hover:border-primary/50 hover:bg-card',
                      )}
                    >
                      {PRODUCT_CATEGORY_LABELS[item]}
                    </Button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
              <form role="search" onSubmit={handleSearchSubmit} className="flex flex-col gap-1.5">
                <Label
                  htmlFor="collection-search"
                  className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Search works
                </Label>
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="collection-search"
                    type="search"
                    value={searchText}
                    onChange={(event: React.ChangeEvent<HTMLInputElement>) =>
                      setSearchText(event.target.value)
                    }
                    placeholder="Crane, peony, mist…"
                    aria-label="Search works"
                    className="w-full bg-card pl-9 sm:w-60"
                  />
                </div>
              </form>

              <div className="flex flex-col gap-1.5">
                <Label
                  htmlFor="collection-sort"
                  className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground"
                >
                  Sort by
                </Label>
                <Select value={sort} onValueChange={handleSortChange}>
                  <SelectTrigger
                    id="collection-sort"
                    aria-label="Sort works"
                    className="w-full bg-card sm:w-52"
                  >
                    <SelectValue placeholder="Featured" />
                  </SelectTrigger>
                  <SelectContent>
                    {SORT_OPTIONS.map((option: SortOption) => (
                      <SelectItem key={option.value} value={option.value}>
                        {option.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/70 pt-4">
            <p className="tnum text-xs text-muted-foreground" aria-live="polite">
              {resultSummary}
            </p>
            {hasActiveFilters || sort !== 'featured' ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="rounded-full text-muted-foreground hover:text-primary"
              >
                <RotateCcw className="size-3.5" />
                Clear filters
              </Button>
            ) : null}
          </div>
        </div>

        {isLoading ? (
          <div className="mt-8">
            <ProductGridSkeleton />
          </div>
        ) : isError ? (
          <div className="mt-8 flex flex-col items-center rounded-lg border border-border bg-card px-6 py-12 text-center sm:px-10">
            <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
            <h2 className="font-display mt-3 text-2xl font-medium">
              The collection could not be loaded
            </h2>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              {getApiErrorMessage(error, 'We could not load the collection.')}
            </p>
            <Button
              type="button"
              className="mt-6 rounded-full"
              onClick={() => {
                void refetch();
              }}
              disabled={isFetching}
            >
              <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
              {isFetching ? 'Trying again…' : 'Try again'}
            </Button>
          </div>
        ) : products.length === 0 ? (
          <div className="mt-8">
            <Empty className="border border-dashed border-border bg-card/60">
              <EmptyHeader>
                <EmptyMedia variant="icon">
                  <Search className="size-5" aria-hidden="true" />
                </EmptyMedia>
                <EmptyTitle className="font-display text-xl">No works match your search</EmptyTitle>
                <EmptyDescription>{buildEmptyDescription()}</EmptyDescription>
              </EmptyHeader>
              <EmptyContent>
                <Button type="button" onClick={handleClearFilters} className="rounded-full">
                  <RotateCcw className="size-4" />
                  Clear filters
                </Button>
              </EmptyContent>
            </Empty>
          </div>
        ) : (
          <div
            className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
            data-ai-section-type="card-list"
          >
            {products.map((product: Product, index: number) => (
              <ProductCard key={product.id} product={product} index={index} priority={index < 3} />
            ))}
          </div>
        )}
      </section>

      {/* Editorial footer */}
      <section className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="rounded-lg bg-gallery px-6 py-10 text-gallery-foreground sm:px-10 sm:py-12 lg:px-14">
          <div className="straw-rule mb-8 opacity-70" aria-hidden="true" />
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-xl">
              <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-wheat">
                Commission a piece
              </p>
              <h2 className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl">
                Have a wall in mind?
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-gallery-foreground/65">
                Bring a reference or an idea to Straw Studio and preview how a made-to-measure
                straw work would sit in your space.
              </p>
            </div>
            <Link
              to="/studio"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-2 self-start rounded-full border border-gallery-foreground/25 px-5 text-sm font-medium text-gallery-foreground transition-colors hover:border-wheat hover:text-wheat focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wheat lg:self-auto"
            >
              Open Straw Studio
              <ArrowRight className="size-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
};

export default ShopPage;
