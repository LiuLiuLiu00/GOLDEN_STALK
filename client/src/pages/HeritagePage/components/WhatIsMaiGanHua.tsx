import React from 'react';
import { Image } from '@/components/ui/image';
import EditionPlaque from '@client/src/components/store/EditionPlaque';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

interface Distinction {
  title: string;
  body: string;
}

const DISTINCTIONS: Distinction[] = [
  {
    title: 'Not a painting',
    body: 'No pigment, no brushwork. The colour is the straw itself.',
  },
  {
    title: 'Not embroidery',
    body: 'No thread, no stitches. Every line is a flat strip of plant.',
  },
  {
    title: 'Not a print',
    body: 'Made once by hand. No two pieces are ever identical.',
  },
];

const MICRO_FACTS: string[] = ['No paint', 'No thread', 'No two alike'];

const WhatIsMaiGanHua: React.FC = () => {
  return (
    <section
      id="meaning"
      className="scroll-mt-28 bg-background py-16 sm:py-24 lg:py-28"
      aria-labelledby="what-is-title"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:items-start lg:gap-16">
          <div>
            <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
              <span className="h-px w-6 bg-wheat" aria-hidden="true" />
              What is Mai Gan Hua?
            </p>
            <h2
              id="what-is-title"
              className="font-display mt-3 max-w-xl text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
            >
              Paint made from the harvest.
            </h2>
            <p className="mt-4 max-w-lg text-sm leading-relaxed text-muted-foreground sm:text-base">
              Wheat straw, cut and inlaid by hand — the material is the colour.
            </p>

            <ul className="mt-8 space-y-4">
              {DISTINCTIONS.map((item: Distinction) => (
                <li
                  key={item.title}
                  className="rounded-md border border-border bg-card p-5 sm:p-6"
                >
                  <h3 className="font-display text-lg font-medium text-foreground sm:text-xl">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    {item.body}
                  </p>
                </li>
              ))}
            </ul>

            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Quick facts">
              {MICRO_FACTS.map((fact: string) => (
                <li
                  key={fact}
                  className="rounded-full border border-border px-3 py-1 text-[11px] uppercase tracking-[0.16em] text-wheat-deep"
                >
                  {fact}
                </li>
              ))}
            </ul>
          </div>

          <figure className="lg:sticky lg:top-32">
            <div className="relative">
              <div className="overflow-hidden rounded-sm border border-border">
                <Image
                  src={STORE_IMAGES.craftHands}
                  alt="Artisan hands inlaying golden wheat-straw strips onto a panel"
                  sizes="(max-width: 1024px) 100vw, 44vw"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
              </div>
              <EditionPlaque
                index="Detail · Hand inlay"
                title="Tweezers, blade, starch paste"
                meta="One strip at a time, on a prepared board"
                className="absolute bottom-4 left-4 hidden max-w-[250px] sm:block"
              />
            </div>
            <figcaption className="mt-4 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
              <span className="h-px w-5 bg-wheat" aria-hidden="true" />
              Kaifeng atelier · inlay in progress
            </figcaption>
          </figure>
        </div>
      </div>
    </section>
  );
};

export default WhatIsMaiGanHua;
