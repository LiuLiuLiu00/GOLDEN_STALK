import React from 'react';
import { useCart } from '@client/src/context/CartContext';
import CartLineItem from './components/CartLineItem';
import CartSummary from './components/CartSummary';
import EmptyBag from './components/EmptyBag';

const CONTAINER = 'mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20';

const CartPage: React.FC = () => {
  const { lines, isReady, itemCount, subtotalCents, updateQuantity, removeItem } = useCart();

  if (!isReady) {
    return (
      <section className={CONTAINER}>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Shopping Bag
        </p>
        <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">Your bag</h1>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className={CONTAINER}>
        <EmptyBag />
      </section>
    );
  }

  return (
    <section className={CONTAINER}>
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Shopping Bag
        </p>
        <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h1 className="font-display text-4xl font-medium sm:text-5xl">Your bag</h1>
          <p className="tnum text-sm text-muted-foreground">
            {itemCount} {itemCount === 1 ? 'piece' : 'pieces'}
          </p>
        </div>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_360px] lg:gap-12">
        <div>
          <ul className="divide-y divide-border border-y border-border">
            {lines.map((line) => (
              <CartLineItem
                key={line.productId}
                line={line}
                onQuantityChange={updateQuantity}
                onRemove={removeItem}
              />
            ))}
          </ul>
          <p className="mt-4 text-xs text-muted-foreground">
            Quantities are limited to five pieces per work to protect the edition.
          </p>
        </div>

        <CartSummary subtotalCents={subtotalCents} />
      </div>
    </section>
  );
};

export default CartPage;
