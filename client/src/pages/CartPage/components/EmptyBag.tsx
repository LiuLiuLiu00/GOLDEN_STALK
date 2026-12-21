import React from 'react';
import { Link } from 'react-router-dom';
import { Frame, ShoppingBag } from 'lucide-react';
import { Button } from '@/components/ui/button';

const EmptyBag: React.FC = () => {
  return (
    <div className="relative mt-8 overflow-hidden rounded-xl border border-border bg-card px-6 py-14 text-center sm:py-20">
      <div className="pointer-events-none absolute inset-x-0 top-0">
        <div className="straw-rule" />
      </div>

      <div className="relative mx-auto flex h-44 w-36 items-center justify-center">
        <div className="absolute inset-0 rounded-md bg-gallery shadow-lg" aria-hidden="true">
          <div className="absolute inset-[10px] rounded-sm border border-wheat/35" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Frame className="size-10 text-wheat/80" />
          </div>
        </div>
        <span className="absolute -bottom-3 -right-4 flex size-11 items-center justify-center rounded-full border border-border bg-background shadow-sm">
          <ShoppingBag className="size-5 text-primary" />
        </span>
      </div>

      <p className="mt-8 text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
        Shopping Bag
      </p>
      <h1 className="font-display mt-3 text-3xl font-medium sm:text-4xl">Your bag is empty</h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-muted-foreground">
        Nothing has been reserved yet. Browse the collection to find a work whose quiet detail
        belongs on your wall — or open any piece and try the wall preview to see how it sits in
        your own room.
      </p>
      <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link to="/shop">Explore the collection</Link>
        </Button>
        <Link
          to="/heritage"
          className="text-sm font-medium text-primary underline-offset-4 transition-colors hover:text-primary/80 hover:underline"
        >
          Discover the craft
        </Link>
      </div>
    </div>
  );
};

export default EmptyBag;
