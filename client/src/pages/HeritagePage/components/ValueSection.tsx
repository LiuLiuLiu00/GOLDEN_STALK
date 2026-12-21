import React from 'react';
import { Clock, Heart, Layers, Leaf, type LucideIcon } from 'lucide-react';

interface ValueItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

interface StatItem {
  value: string;
  label: string;
}

const VALUES: ValueItem[] = [
  {
    icon: Layers,
    title: 'Material honesty',
    body: 'No paint, no foil, no print. What you see is wheat, grain by grain.',
  },
  {
    icon: Clock,
    title: 'Patience & rarity',
    body: 'A single piece can take 40–80 hours; editions are capped at 12–60.',
  },
  {
    icon: Leaf,
    title: 'Sustainable by nature',
    body: 'Made from a harvest by-product, dyed with plants and minerals.',
  },
  {
    icon: Heart,
    title: 'Cultural continuity',
    body: 'Every edition supports the Kaifeng artisans and the next generation.',
  },
];

const STATS: StatItem[] = [
  { value: '2,000+', label: 'years of tradition' },
  { value: '40–80', label: 'hours at the bench' },
  { value: '12–60', label: 'works per edition' },
  { value: '100%', label: 'hand-inlaid straw' },
];

const ValueSection: React.FC = () => {
  return (
    <section className="bg-background py-16 sm:py-24 lg:py-28" aria-labelledby="value-title">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:gap-16">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
              <span className="h-px w-6 bg-wheat" aria-hidden="true" />
              Why it matters
            </p>
            <h2
              id="value-title"
              className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
            >
              Value you can see in the grain.
            </h2>
            <figure className="mt-8 border-l-2 border-wheat pl-5 sm:pl-6">
              <blockquote className="font-display text-2xl font-medium leading-snug text-foreground sm:text-[28px]">
                &ldquo;Nothing is painted on. Everything is already in the stalk.&rdquo;
              </blockquote>
              <figcaption className="mt-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
                The atelier&rsquo;s way of working
              </figcaption>
            </figure>
          </div>

          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2">
            {VALUES.map((value: ValueItem) => {
              const Icon = value.icon;
              return (
                <div key={value.title} className="border-t border-border pt-5">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="font-display mt-3 text-xl font-medium text-foreground">
                    {value.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                    {value.body}
                  </p>
                </div>
              );
            })}
          </div>
        </div>

        <div className="straw-rule mt-14 sm:mt-16" />

        <dl className="mt-10 grid grid-cols-2 gap-8 sm:grid-cols-4">
          {STATS.map((stat: StatItem) => (
            <div key={stat.label}>
              <dt className="sr-only">{stat.label}</dt>
              <dd>
                <span className="tnum font-display block text-3xl font-medium text-foreground sm:text-4xl">
                  {stat.value}
                </span>
                <span className="mt-1.5 block text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {stat.label}
                </span>
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
};

export default ValueSection;
