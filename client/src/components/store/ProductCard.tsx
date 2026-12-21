import React from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { toast } from 'sonner';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import { useCart } from '@client/src/context/CartContext';
import { trackEvent } from '@client/src/lib/analytics';
import {
  formatUsd,
  PRODUCT_CATEGORY_LABELS,
  type Product,
} from '@shared/api.interface';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  index?: number;
}

const ProductCard: React.FC<ProductCardProps> = ({ product, priority = false, index = 0 }) => {
  const { addItem } = useCart();
  const soldOut = product.stock <= 0;

  const handleAdd = () => {
    if (soldOut) return;
    addItem(product, 1);
    toast.success('Added to your bag', { description: product.name });
    void trackEvent('add_to_cart', {
      pagePath: window.location.pathname,
      productId: product.id,
      productSlug: product.slug,
      productName: product.name,
      valueCents: product.priceCents,
      currency: product.currency,
    });
  };

  return (
    <article className="group flex flex-col">
      <Link
        to={`/shop/${product.slug}`}
        className="block rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background"
        aria-label={`View ${product.name}`}
      >
        <div className="relative overflow-hidden rounded-lg bg-gallery p-2.5 shadow-sm transition-all duration-500 ease-out group-hover:-translate-y-1.5 group-hover:border-wheat/40 group-hover:shadow-xl sm:p-3">
          <div className="relative aspect-[4/5] overflow-hidden rounded-sm bg-gallery">
            <Image
              src={resolveImageUrl(product.imageUrl)}
              alt={`${product.name} — handcrafted wheat-straw artwork`}
              sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
              loading={priority ? 'eager' : 'lazy'}
              className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.035]"
            />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-gallery/45 via-transparent to-transparent opacity-60 transition-opacity duration-500 group-hover:opacity-80" />
          </div>

          {product.badge ? (
            <span className="absolute left-5 top-5 rounded-full bg-background/92 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-foreground shadow-xs backdrop-blur-sm">
              {product.badge}
            </span>
          ) : null}

          {soldOut ? (
            <span className="absolute right-5 top-5 rounded-full bg-gallery/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.16em] text-gallery-foreground">
              Sold out
            </span>
          ) : null}

          <div className="edition-plaque pointer-events-none absolute bottom-5 left-5 right-5 hidden translate-y-2 rounded-md px-3.5 py-2.5 opacity-0 transition-all duration-500 group-hover:translate-y-0 group-hover:opacity-100 sm:block">
            <div className="flex items-center gap-2">
              <span className="h-px w-4 bg-wheat-deep" />
              <span className="tnum text-[9px] uppercase tracking-[0.2em] text-wheat-deep">
                {String(index + 1).padStart(2, '0')} / Studio edition
              </span>
            </div>
            <div className="mt-1 flex items-end justify-between gap-3">
              <div>
                <p className="font-display text-[15px] font-medium leading-tight text-foreground">
                  {product.name}
                </p>
                <p className="tnum mt-1 text-[10px] text-muted-foreground">
                  {product.dimensions} · {product.edition}
                </p>
              </div>
              <span className="tnum text-xs font-medium text-primary">
                {formatUsd(product.priceCents)}
              </span>
            </div>
          </div>
        </div>
      </Link>

      <div className="mt-4 flex flex-1 items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-primary/80">
            {PRODUCT_CATEGORY_LABELS[product.category]}
          </p>
          <Link to={`/shop/${product.slug}`} className="mt-1 block">
            <h3 className="font-display truncate text-xl font-medium leading-tight text-foreground transition-colors group-hover:text-primary">
              {product.name}
            </h3>
          </Link>
          <p className="tnum mt-1.5 text-[11px] text-muted-foreground">
            {product.dimensions} · {product.edition}
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <p className="tnum text-sm font-medium text-foreground">
            {formatUsd(product.priceCents)}
          </p>
          <button
            type="button"
            onClick={handleAdd}
            disabled={soldOut}
            aria-label={soldOut ? `${product.name} is sold out` : `Add ${product.name} to bag`}
            className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border bg-card px-3 text-[11px] font-medium text-foreground transition-all hover:border-primary/50 hover:bg-accent disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus className="size-3.5" />
            {soldOut ? 'Sold out' : 'Add'}
          </button>
        </div>
      </div>
    </article>
  );
};

export default ProductCard;
