import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Award, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  FREE_SHIPPING_THRESHOLD_CENTS,
  STANDARD_SHIPPING_CENTS,
  calculateShippingCents,
  formatUsd,
  formatUsdExact,
} from '@shared/api.interface';

interface CartSummaryProps {
  subtotalCents: number;
}

const CartSummary: React.FC<CartSummaryProps> = ({ subtotalCents }) => {
  const shippingCents = calculateShippingCents(subtotalCents);
  const totalCents = subtotalCents + shippingCents;
  const remainingForFreeShipping = FREE_SHIPPING_THRESHOLD_CENTS - subtotalCents;

  return (
    <aside className="lg:sticky lg:top-24 lg:self-start">
      <div className="rounded-lg border border-border bg-card p-5 sm:p-6">
        <h2 className="font-display text-2xl font-medium">Order summary</h2>

        <dl className="mt-5 space-y-3 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Subtotal</dt>
            <dd className="tnum font-medium text-foreground">{formatUsdExact(subtotalCents)}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-muted-foreground">Shipping</dt>
            <dd className="tnum font-medium text-foreground">
              {shippingCents === 0
                ? 'Complimentary'
                : formatUsdExact(STANDARD_SHIPPING_CENTS)}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4 border-t border-border pt-3">
            <dt className="font-medium text-foreground">Total</dt>
            <dd className="tnum text-base font-semibold text-foreground">
              {formatUsdExact(totalCents)}
            </dd>
          </div>
        </dl>

        {remainingForFreeShipping > 0 ? (
          <p className="mt-4 border-l-2 border-wheat-deep pl-3 text-xs leading-relaxed text-muted-foreground">
            Add {formatUsd(remainingForFreeShipping)} more for complimentary insured shipping.
          </p>
        ) : null}

        <Button asChild size="lg" className="mt-6 w-full">
          <Link to="/checkout">
            Continue to checkout
            <ArrowRight className="size-4" />
          </Link>
        </Button>

        <Link
          to="/shop"
          className="mt-3 block text-center text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
        >
          Continue browsing
        </Link>

        <ul className="mt-6 space-y-3 border-t border-border pt-5 text-xs leading-relaxed text-muted-foreground">
          <li className="flex gap-2.5">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
            <span>
              Every work travels fully insured in a custom protective crate, with tracking shared
              as soon as it leaves the atelier.
            </span>
          </li>
          <li className="flex gap-2.5">
            <Award className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
            <span>
              A certificate of authenticity signed by the artist is enclosed with each piece.
            </span>
          </li>
        </ul>
      </div>
    </aside>
  );
};

export default CartSummary;
