import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

interface HeritageFact {
  value: string;
  label: string;
}

const FACTS: HeritageFact[] = [
  { value: '2,000+', label: 'years of tradition' },
  { value: '12', label: 'hand stages' },
  { value: '12–60', label: 'works per edition' },
];

const HeritageFeature: React.FC = () => {
  return (
    <section
      className="border-t border-border bg-background py-16 sm:py-24 lg:py-28"
      aria-labelledby="heritage-feature-title"
    >
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 sm:px-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-center lg:gap-16 lg:px-12">
        <figure className="relative">
          <div className="overflow-hidden rounded-sm border border-border">
            <Image
              src={STORE_IMAGES.craftHands}
              alt="Artisan hands inlaying golden wheat-straw strips"
              sizes="(max-width: 1024px) 100vw, 46vw"
              className="aspect-[4/3] w-full object-cover"
            />
          </div>
          <figcaption className="mt-3 flex items-center gap-3 text-[11px] uppercase tracking-[0.2em] text-muted-foreground">
            <span className="h-px w-5 bg-wheat" aria-hidden="true" />
            Kaifeng atelier · hand inlay, strand by strand
          </figcaption>
        </figure>

        <div>
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            The Craft · Mai Gan Hua
          </p>
          <h2
            id="heritage-feature-title"
            className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
          >
            An art made from the harvest itself.
          </h2>
          <div className="mt-5 space-y-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            <p>
              Mai Gan Hua — literally &ldquo;wheat-straw painting&rdquo; — is an ancient Chinese
              folk art born in the wheat fields around Kaifeng, Henan. Instead of mixing pigment on
              a palette, artisans use the stalk itself: split, dyed with plants and minerals,
              burnished until it gleams, then cut and inlaid strand by strand into images of cranes,
              peonies, tigers and misty mountains.
            </p>
            <p>
              The craft has been passed from hand to hand for more than two thousand years and was
              inscribed on China&rsquo;s National List of Intangible Cultural Heritage in 2008. Every
              work is made in a small numbered edition, signed and framed behind museum glazing.
            </p>
          </div>

          <div className="straw-rule my-8" />

          <dl className="grid grid-cols-3 gap-4 sm:gap-8">
            {FACTS.map((fact: HeritageFact) => (
              <div key={fact.label} className="border-t border-border pt-4">
                <dt className="tnum font-display text-2xl font-medium text-foreground sm:text-3xl">
                  {fact.value}
                </dt>
                <dd className="mt-1 text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
                  {fact.label}
                </dd>
              </div>
            ))}
          </dl>

          <Link
            to="/heritage"
            className="group mt-8 inline-flex items-center gap-2 text-sm font-medium text-primary transition-colors hover:text-foreground"
          >
            Read the full story of the craft
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default HeritageFeature;
