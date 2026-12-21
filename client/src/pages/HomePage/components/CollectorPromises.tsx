import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BadgeCheck, Hand, Truck, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface PromiseItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

const PROMISES: PromiseItem[] = [
  {
    icon: BadgeCheck,
    title: 'Certificate of authenticity',
    body: 'Each work arrives signed, numbered and entered in the atelier ledger, with a certificate naming its edition and maker.',
  },
  {
    icon: Truck,
    title: 'Insured worldwide delivery',
    body: 'Framed behind museum glazing and packed in a custom protective crate. Every shipment is fully insured door to door and tracked.',
  },
  {
    icon: Hand,
    title: 'Hand-finished in Kaifeng',
    body: 'Cut, dyed, inlaid and framed by artisans in our Kaifeng atelier — no prints, no outsourcing, no shortcuts.',
  },
];

const CollectorPromises: React.FC = () => {
  return (
    <section className="bg-background py-16 sm:py-24 lg:py-28" aria-labelledby="promises-title">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-8 sm:grid-cols-3 sm:gap-6 lg:gap-10">
          {PROMISES.map((promise: PromiseItem) => {
            const Icon = promise.icon;
            return (
              <div key={promise.title} className="border-t border-border pt-5">
                <span className="inline-flex size-10 items-center justify-center rounded-full bg-accent text-primary">
                  <Icon className="size-5" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-4 text-xl font-medium text-foreground">
                  {promise.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {promise.body}
                </p>
              </div>
            );
          })}
        </div>

        <div className="mt-14 border-t border-border pt-12 text-center sm:mt-16 sm:pt-14">
          <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
            Begin your collection
          </p>
          <h2
            id="promises-title"
            className="font-display mx-auto mt-3 max-w-2xl text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
          >
            A golden harvest, ready for your wall.
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Every piece is framed, numbered and accompanied by a certificate signed in Kaifeng.
            Complimentary worldwide delivery on orders over $500.
          </p>
          <Button asChild size="lg" className="mt-7 rounded-full">
            <Link to="/shop">
              Explore the collection
              <ArrowRight />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default CollectorPromises;
