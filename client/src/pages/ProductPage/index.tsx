import React, { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  ChevronRight,
  CircleAlert,
  Eye,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { toast } from 'sonner';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import EditionPlaque from '@/components/store/EditionPlaque';
import ProductCard from '@/components/store/ProductCard';
import WallPreview from '@/components/store/WallPreview';
import ProductDetailSkeleton from './components/ProductDetailSkeleton';
import { useProduct } from '@/hooks/use-store';
import { useCart } from '@/context/CartContext';
import { getApiErrorMessage } from '@/lib/api-error';
import { resolveImageUrl } from '@/lib/local-images';
import { STORE_IMAGES } from '@/lib/store-constants';
import { trackEvent } from '@/lib/analytics';
import { cn } from '@/lib/utils';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  PRODUCT_CATEGORY_LABELS,
  formatUsd,
  type Product,
} from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

function readHttpStatus(error: unknown): number | undefined {
  if (typeof error !== 'object' || error === null) return undefined;
  if (!('response' in error)) return undefined;
  const response: unknown = error.response;
  if (typeof response !== 'object' || response === null) return undefined;
  if (!('status' in response)) return undefined;
  return typeof response.status === 'number' ? response.status : undefined;
}

const ProductPage: React.FC = () => {
  const params = useParams<{ slug?: string }>();
  const slug: string = params.slug ?? '';
  const { data, isLoading, isError, error, refetch, isFetching } = useProduct(slug);
  const { addItem } = useCart();
  const [quantity, setQuantity] = useState<number>(1);
  const [justAdded, setJustAdded] = useState<boolean>(false);
  const trackedProductRef = useRef<string>('');

  const product: Product | undefined = data?.product;
  const productId: string = product?.id ?? '';

  useEffect(() => {
    setQuantity(1);
    setJustAdded(false);
  }, [productId]);

  useEffect(() => {
    if (!product) return;
    if (trackedProductRef.current === product.id) return;
    trackedProductRef.current = product.id;
    void trackEvent('product_view', {
      pagePath: `/shop/${product.slug}`,
      pageTitle: product.name,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      valueCents: product.priceCents,
      currency: product.currency,
    });
  }, [product]);

  useEffect(() => {
    if (!justAdded) return undefined;
    const timer = window.setTimeout(() => setJustAdded(false), 2200);
    return () => window.clearTimeout(timer);
  }, [justAdded]);

  if (isLoading) {
    return <ProductDetailSkeleton />;
  }

  if (isError || !product) {
    const status: number | undefined = isError ? readHttpStatus(error) : undefined;
    const isNotFound: boolean = status === 404 || slug.length === 0;
    const message: string = isNotFound
      ? 'We could not find this work. It may have been archived or moved to another collection.'
      : getApiErrorMessage(error, 'We could not load this work.');

    return (
      <section className="mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12">
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-lg border border-border bg-card px-6 py-12 text-center sm:px-10">
          <CircleAlert className="size-6 text-destructive" aria-hidden="true" />
          <p className="mt-4 text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
            {isNotFound ? 'Work not found' : 'Something went wrong'}
          </p>
          <h1 className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl">
            {isNotFound ? 'This piece is no longer on view' : 'The work could not be loaded'}
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{message}</p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Button
              type="button"
              className="rounded-full"
              onClick={() => {
                void refetch();
              }}
              disabled={isFetching || slug.length === 0}
            >
              <RefreshCw className={cn('size-4', isFetching && 'animate-spin')} />
              {isFetching ? 'Trying again…' : 'Try again'}
            </Button>
            <Button asChild variant="outline" className="rounded-full bg-card">
              <Link to="/shop">
                <ArrowLeft className="size-4" />
                Back to the collection
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  const categoryLabel: string = PRODUCT_CATEGORY_LABELS[product.category];
  const soldOut: boolean = product.stock <= 0;
  const compareAtCents: number | null = product.compareAtCents;
  const savingsCents: number =
    compareAtCents !== null && compareAtCents > product.priceCents
      ? compareAtCents - product.priceCents
      : 0;
  const maxQuantity: number = Math.max(1, Math.min(5, product.stock));
  const quantityOptions: number[] = Array.from(
    { length: maxQuantity },
    (_: unknown, index: number): number => index + 1,
  );
  const plaqueIndex: string = `No. ${String(Math.max(1, product.sortOrder)).padStart(2, '0')} · Studio edition`;
  const stockLabel: string = soldOut
    ? 'Sold out'
    : `In stock — ${product.stock} ${product.stock === 1 ? 'work' : 'works'} remaining`;
  const related: Product[] = data?.related ?? [];

  const handleQuantityChange = (value: string) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed)) return;
    setQuantity(Math.min(Math.max(parsed, 1), maxQuantity));
  };

  const handleAddToBag = () => {
    if (soldOut) return;
    addItem(product, quantity);
    setJustAdded(true);
    toast.success('Added to your bag', {
      description: `${product.name} — ${quantity} ${quantity === 1 ? 'work' : 'works'}`,
    });
    void trackEvent('add_to_cart', {
      pagePath: `/shop/${product.slug}`,
      pageTitle: product.name,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      valueCents: product.priceCents * quantity,
      currency: product.currency,
    });
  };

  return (
    <div className="pb-0">
      <section className="mx-auto w-full max-w-[1280px] px-5 py-10 sm:px-8 lg:px-12 lg:py-16">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-12">
          {/* Artwork on a dark gallery wall */}
          <div className="relative min-w-0">
            <div className="relative overflow-hidden rounded-lg bg-gallery p-4 shadow-xl sm:p-7">
              <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-gallery">
                <Image
                  src={resolveImageUrl(product.imageUrl)}
                  alt={`${product.name} — handcrafted wheat-straw artwork`}
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  loading="eager"
                  className="h-full w-full object-cover"
                />
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-gallery/50 via-transparent to-transparent" />
              </div>

              {product.badge ? (
                <span className="absolute left-6 top-6 rounded-full bg-background/92 px-3 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-foreground shadow-xs backdrop-blur-sm">
                  {product.badge}
                </span>
              ) : null}

              {soldOut ? (
                <span className="absolute right-6 top-6 rounded-full bg-gallery/85 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-gallery-foreground">
                  Sold out
                </span>
              ) : null}

              <div className="absolute bottom-6 left-6 right-6 sm:bottom-9 sm:left-9 sm:right-auto sm:max-w-[280px]">
                <EditionPlaque
                  tone="light"
                  index={plaqueIndex}
                  title={product.name}
                  meta={`${product.dimensions} · ${product.edition}`}
                />
              </div>
            </div>
          </div>

          {/* Details */}
          <div className="flex min-w-0 flex-col gap-6">
            <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
              <Link to="/shop" className="transition-colors hover:text-primary">
                Shop
              </Link>
              <ChevronRight className="size-3.5 shrink-0 text-border" aria-hidden="true" />
              <Link
                to={`/shop?category=${product.category}`}
                className="transition-colors hover:text-primary"
              >
                {categoryLabel}
              </Link>
              <ChevronRight className="size-3.5 shrink-0 text-border" aria-hidden="true" />
              <span className="text-foreground/80" aria-current="page">
                {product.name}
              </span>
            </nav>

            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
                {categoryLabel}
              </p>
              <h1 className="font-display mt-2 text-4xl font-medium leading-[1.02] sm:text-5xl">
                {product.name}
              </h1>
              <p className="mt-3 text-base leading-relaxed text-foreground/70">
                {product.subtitle}
              </p>
            </div>

            <div className="flex flex-wrap items-end gap-x-3 gap-y-1.5">
              <p className="tnum font-display text-3xl font-medium text-foreground">
                {formatUsd(product.priceCents)}
              </p>
              {savingsCents > 0 && compareAtCents !== null ? (
                <>
                  <p className="tnum text-sm text-muted-foreground line-through">
                    {formatUsd(compareAtCents)}
                  </p>
                  <span className="tnum rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-medium text-accent-foreground">
                    Save {formatUsd(savingsCents)}
                  </span>
                </>
              ) : null}
            </div>

            <p className="text-sm leading-relaxed text-foreground/75">{product.description}</p>

            <dl className="grid grid-cols-1 gap-x-6 gap-y-4 border-y border-border/70 py-5 sm:grid-cols-2">
              <div>
                <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Dimensions
                </dt>
                <dd className="tnum mt-1 text-sm text-foreground">{product.dimensions}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Edition
                </dt>
                <dd className="tnum mt-1 text-sm text-foreground">{product.edition}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Making time
                </dt>
                <dd className="tnum mt-1 text-sm text-foreground">{product.craftTime}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Materials
                </dt>
                <dd className="mt-1 text-sm text-foreground">{product.materials}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-[10px] uppercase tracking-[0.18em] text-muted-foreground">
                  Stock
                </dt>
                <dd
                  className={cn(
                    'tnum mt-1 text-sm',
                    soldOut ? 'text-destructive' : 'text-foreground',
                  )}
                >
                  {stockLabel}
                </dd>
              </div>
            </dl>

            <div className="space-y-3">
              <div className="flex flex-wrap items-end gap-3">
                <div className="w-32 space-y-1.5">
                  <Label
                    htmlFor="product-quantity"
                    className="text-[11px] uppercase tracking-[0.16em] text-muted-foreground"
                  >
                    Quantity
                  </Label>
                  <Select
                    value={String(quantity)}
                    onValueChange={handleQuantityChange}
                    disabled={soldOut}
                  >
                    <SelectTrigger
                      id="product-quantity"
                      aria-label="Quantity"
                      className="w-full bg-card"
                      disabled={soldOut}
                    >
                      <SelectValue placeholder="1" />
                    </SelectTrigger>
                    <SelectContent>
                      {quantityOptions.map((option: number) => (
                        <SelectItem key={option} value={String(option)}>
                          {option}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <Button
                  type="button"
                  size="lg"
                  onClick={handleAddToBag}
                  disabled={soldOut}
                  className="flex-1 rounded-full"
                >
                  {soldOut ? (
                    'Sold out'
                  ) : justAdded ? (
                    <>
                      <Check className="size-4" />
                      Added to bag
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="size-4" />
                      Add to bag
                    </>
                  )}
                </Button>
              </div>

              <Button
                asChild
                variant="outline"
                size="lg"
                className="w-full rounded-full bg-card hover:border-primary/50"
              >
                <UniversalLink to="#wall-preview">
                  <Eye className="size-4" />
                  Preview on your wall
                </UniversalLink>
              </Button>

              <ul className="flex flex-col gap-2 pt-1 text-xs text-muted-foreground sm:flex-row sm:flex-wrap sm:gap-x-5">
                <li className="flex items-center gap-1.5">
                  <Award className="size-3.5 shrink-0 text-wheat-deep" aria-hidden="true" />
                  Certificate of authenticity included
                </li>
                <li className="flex items-center gap-1.5">
                  <ShieldCheck className="size-3.5 shrink-0 text-wheat-deep" aria-hidden="true" />
                  Insured shipping
                </li>
                <li className="flex items-center gap-1.5">
                  <Truck className="size-3.5 shrink-0 text-wheat-deep" aria-hidden="true" />
                  Complimentary over {formatUsd(FREE_SHIPPING_THRESHOLD_CENTS)}
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <div className="straw-rule" aria-hidden="true" />

      {/* Wall preview */}
      <section
        id="wall-preview"
        className="scroll-mt-36 bg-gallery py-16 text-gallery-foreground sm:py-24 lg:py-28"
      >
        <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
          <WallPreview imageUrl={resolveImageUrl(product.imageUrl)} name={product.name} />
        </div>
      </section>

      <div className="straw-rule" aria-hidden="true" />

      {/* Story and collector notes */}
      <section className="mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:items-center lg:gap-12">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
              From the studio
            </p>
            <h2 className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl">
              The story behind the work
            </h2>
            <p className="mt-5 text-base leading-relaxed text-foreground/80">{product.story}</p>
            <Link
              to="/heritage"
              className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary/80"
            >
              Discover the craft
              <ArrowRight className="size-4" />
            </Link>
          </div>
          <div className="relative min-w-0 overflow-hidden rounded-lg bg-gallery p-2 shadow-xl">
            <div className="relative aspect-[4/3] overflow-hidden rounded-sm bg-gallery">
              <Image
                src={STORE_IMAGES.craftHands}
                alt="An artisan arranging dyed wheat-straw fibres by hand in the studio"
                sizes="(max-width: 1024px) 100vw, 45vw"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        <div className="mt-14 grid gap-8 lg:mt-20 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-12">
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
              Collector notes
            </p>
            <h2 className="font-display mt-3 text-3xl font-medium leading-tight">
              Details &amp; care
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
              Everything you need to hang, live with, and preserve your piece for generations.
            </p>
          </div>

          <Accordion type="single" collapsible defaultValue="making" className="w-full min-w-0">
            <AccordionItem value="making">
              <AccordionTrigger className="font-display text-base">Materials &amp; making</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                Made from {product.materials.toLowerCase()}. The work was {product.craftTime} in
                the making: each straw is split by hand, dyed with natural pigments, pressed flat
                and laid onto the panel fibre by fibre.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="care">
              <AccordionTrigger className="font-display text-base">Care &amp; display</AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                Keep the work out of direct sunlight and away from damp walls. Dust gently with a
                soft, dry brush along the direction of the straw fibres, and avoid glass cleaners
                or moisture. The sealed natural straw needs no polish and will hold its lustre for
                decades.
              </AccordionContent>
            </AccordionItem>
            <AccordionItem value="shipping">
              <AccordionTrigger className="font-display text-base">
                Shipping &amp; returns
              </AccordionTrigger>
              <AccordionContent className="text-sm leading-relaxed text-muted-foreground">
                Each work is inspected, wrapped in acid-free tissue and shipped fully insured in a
                custom crate. Orders over {formatUsd(FREE_SHIPPING_THRESHOLD_CENTS)} ship
                complimentary worldwide. Returns are accepted within 14 days of delivery in the
                original packaging.
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
      </section>

      {related.length > 0 ? (
        <section className="border-t border-border/70 bg-background py-16 sm:py-24">
          <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
                  Continue the collection
                </p>
                <h2 className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl">
                  Related works
                </h2>
              </div>
              <Link
                to="/shop"
                className="inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-primary/80"
              >
                View the full collection
                <ArrowRight className="size-4" />
              </Link>
            </div>
            <div
              className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8"
              data-ai-section-type="card-list"
            >
              {related.map((item: Product, index: number) => (
                <ProductCard key={item.id} product={item} index={index} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </div>
  );
};

export default ProductPage;
