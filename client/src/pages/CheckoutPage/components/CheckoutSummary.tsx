import React from 'react';
import { Award, ShieldCheck } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import { useCart } from '@client/src/context/CartContext';
import {
  calculateShippingCents,
  formatUsdExact,
} from '@shared/api.interface';

const CheckoutSummary: React.FC = () => {
  const { lines, subtotalCents } = useCart();
  const shippingCents = calculateShippingCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents;

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium">Order summary</h2>

        <ul className="mt-5 divide-y divide-border border-y border-border">
          {lines.map((line) => (
            <li key={line.productId} className="flex items-center gap-3.5 py-4">
              <div className="relative size-16 shrink-0 overflow-hidden rounded-md bg-gallery p-1 shadow-sm">
                <Image
                  src={resolveImageUrl(line.imageUrl)}
                  alt={`${line.name} — handcrafted wheat-straw artwork`}
                  width={64}
                  height={80}
                  className="h-full w-full rounded-sm object-cover"
                />
                <span className="tnum absolute right-0 top-0 flex size-5 items-center justify-center rounded-bl-md bg-background/95 text-[10px] font-medium text-foreground">
                  {line.quantity}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <p className="font-display truncate text-sm font-medium leading-tight text-foreground">
                  {line.name}
                </p>
                <p className="tnum mt-1 text-[11px] text-muted-foreground">
                  {line.quantity} × {formatUsdExact(line.priceCents)}
                </p>
              </div>
              <p className="tnum shrink-0 text-sm font-medium text-foreground">
                {formatUsdExact(line.priceCents * line.quantity)}
              </p>
            </li>
          ))}
        </ul>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tnum font-medium text-foreground">{formatUsdExact(subtotalCents)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="tnum font-medium text-foreground">
              {shippingCents === 0 ? 'Complimentary' : formatUsdExact(shippingCents)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
            <dt className="font-medium text-foreground">Total</dt>
            <dd className="tnum text-base font-semibold text-foreground">
              {formatUsdExact(totalCents)}
            </dd>
          </div>
        </dl>

        <ul className="mt-6 space-y-3 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
          <li className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
            <span>
              Fully insured worldwide shipping in a custom protective crate, with tracking from
              the moment it leaves the atelier.
            </span>
          </li>
          <li className="flex gap-2.5">
            <Award className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
            <span>
              Each work arrives with a signed certificate of authenticity and hanging guidance.
            </span>
          </li>
        </ul>
      </div>
    </aside>
  );
};

export default CheckoutSummary;
