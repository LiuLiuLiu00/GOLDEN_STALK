import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import EditionPlaque from '@client/src/components/store/EditionPlaque';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

const HomeHero: React.FC = () => {
  return (
    <section
      className="relative isolate overflow-hidden bg-gallery text-gallery-foreground"
      aria-labelledby="hero-title"
    >
      <div className="absolute inset-0 -z-10">
        <Image
          src={STORE_IMAGES.hero}
          alt="A large wheat-straw artwork mounted on a dark gallery wall, lit by warm evening light"
          sizes="100vw"
          loading="eager"
          className="h-full w-full object-cover object-[78%_center] sm:object-[68%_center]"
        />
        <div className="gallery-vignette absolute inset-0" />
        <div className="absolute inset-0 bg-gallery/40 sm:bg-gallery/20" />
      </div>

      <div className="mx-auto flex w-full max-w-[1280px] flex-col justify-center px-5 pb-10 pt-8 sm:px-8 sm:pb-16 sm:pt-16 lg:min-h-[82vh] lg:px-12 lg:pb-24 lg:pt-24">
        <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-end lg:gap-12">
          <div className="max-w-3xl">
            <p className="rise flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat">
              <span className="h-px w-6 bg-wheat" aria-hidden="true" />
              Intangible Cultural Heritage of China
            </p>
            <h1
              id="hero-title"
              className="rise font-display mt-4 text-[clamp(2.5rem,7vw,6.75rem)] font-medium leading-[0.95] tracking-[-0.03em] text-gallery-foreground sm:mt-5"
              style={{ animationDelay: '80ms' }}
            >
              The harvest, gilded into art.
            </h1>
            <p
              className="rise mt-4 max-w-xl text-sm leading-relaxed text-gallery-foreground/75 sm:mt-5 sm:text-base lg:text-lg"
              style={{ animationDelay: '160ms' }}
            >
              Mai Gan Hua is an ancient Chinese wheat-straw art from Kaifeng. Artisans cut, dye and
              inlay golden stalks by hand into luminous, museum-grade works — no paint, only the
              harvest.
            </p>
            <div
              className="rise mt-6 flex flex-wrap items-center gap-3 sm:mt-7"
              style={{ animationDelay: '240ms' }}
            >
              <Button
                asChild
                size="lg"
                className="rounded-full focus-visible:ring-wheat focus-visible:ring-offset-2 focus-visible:ring-offset-gallery"
              >
                <Link to="/shop">
                  Explore the collection
                  <ArrowRight />
                </Link>
              </Button>
              <Button
                asChild
                size="lg"
                variant="ghost"
                className="rounded-full border border-gallery-foreground/30 bg-gallery/30 text-gallery-foreground hover:bg-gallery-foreground/10 focus-visible:ring-wheat focus-visible:ring-offset-2 focus-visible:ring-offset-gallery"
              >
                <Link to="/heritage">
                  See how it&apos;s made
                  <ArrowUpRight />
                </Link>
              </Button>
            </div>
          </div>

          <div className="rise lg:justify-self-end" style={{ animationDelay: '320ms' }}>
            <EditionPlaque
              tone="dark"
              index="No. 01 · Studio edition"
              title="Crane at Dawn"
              meta="60 × 80 cm · Edition of 40"
              className="max-w-[260px]"
            />
          </div>
        </div>
      </div>

      <div className="straw-rule absolute inset-x-0 bottom-0" />
    </section>
  );
};

export default HomeHero;
