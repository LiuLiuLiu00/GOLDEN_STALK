import React from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import type { CartLine } from '@client/src/context/CartContext';
import { formatUsdExact } from '@shared/api.interface';

interface CartLineItemProps {
  line: CartLine;
  onQuantityChange: (productId: string, quantity: number) => void;
  onRemove: (productId: string) => void;
}

const QUANTITY_STEP_BUTTON =
  'inline-flex size-8 items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent disabled:pointer-events-none disabled:opacity-35';

const CartLineItem: React.FC<CartLineItemProps> = ({
  line,
  onQuantityChange,
  onRemove,
}) => {
  const maxQuantity = Math.max(1, Math.min(5, line.stock));
  const canDecrease = line.quantity > 1;
  const canIncrease = line.quantity < maxQuantity;
  const lineTotalCents = line.priceCents * line.quantity;

  return (
    <li className="flex gap-4 py-6 first:pt-0 last:pb-0 sm:gap-6">
      <Link
        to={`/shop/${line.slug}`}
        className="relative aspect-[4/5] w-24 shrink-0 overflow-hidden rounded-md bg-gallery p-1.5 shadow-sm transition-shadow duration-300 hover:shadow-lg sm:w-28"
        aria-label={`View ${line.name}`}
      >
        <Image
          src={resolveImageUrl(line.imageUrl)}
          alt={`${line.name} — handcrafted wheat-straw artwork`}
          sizes="112px"
          className="h-full w-full rounded-sm object-cover"
        />
      </Link>

      <div className="flex min-w-0 flex-1 flex-col justify-between gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <Link
              to={`/shop/${line.slug}`}
              className="font-display block text-lg font-medium leading-tight text-foreground transition-colors hover:text-primary"
            >
              {line.name}
            </Link>
            <p className="tnum mt-1.5 text-[11px] text-muted-foreground">
              {line.dimensions} · {line.edition}
            </p>
            <p className="tnum mt-2 text-sm text-foreground/80">
              {formatUsdExact(line.priceCents)}
            </p>
          </div>

          <button
            type="button"
            onClick={() => onRemove(line.productId)}
            aria-label={`Remove ${line.name} from bag`}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-transparent px-2.5 py-1.5 text-[11px] font-medium text-muted-foreground transition-colors hover:border-destructive/30 hover:bg-destructive/8 hover:text-destructive"
          >
            <Trash2 className="size-3.5" />
            <span>Remove</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            className="inline-flex items-center gap-0.5 rounded-full border border-border bg-card p-0.5"
            role="group"
            aria-label={`Quantity for ${line.name}`}
          >
            <button
              type="button"
              onClick={() => onQuantityChange(line.productId, line.quantity - 1)}
              disabled={!canDecrease}
              aria-label={`Decrease quantity for ${line.name}`}
              className={QUANTITY_STEP_BUTTON}
            >
              <Minus className="size-3.5" />
            </button>
            <span className="tnum w-7 text-center text-sm font-medium" aria-live="polite">
              {line.quantity}
            </span>
            <button
              type="button"
              onClick={() => onQuantityChange(line.productId, line.quantity + 1)}
              disabled={!canIncrease}
              aria-label={`Increase quantity for ${line.name}`}
              className={QUANTITY_STEP_BUTTON}
            >
              <Plus className="size-3.5" />
            </button>
          </div>

          <p className="tnum text-sm font-medium text-foreground">
            {formatUsdExact(lineTotalCents)}
          </p>
        </div>
      </div>
    </li>
  );
};

export default CartLineItem;
