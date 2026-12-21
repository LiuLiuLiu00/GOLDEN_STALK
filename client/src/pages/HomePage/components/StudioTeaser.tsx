import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import EditionPlaque from '@client/src/components/store/EditionPlaque';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

const StudioTeaser: React.FC = () => {
  return (
    <section
      className="relative overflow-hidden bg-accent text-accent-foreground"
      aria-labelledby="studio-teaser-title"
    >
      <div className="straw-rule absolute inset-x-0 top-0" />
      <div className="mx-auto grid w-full max-w-[1280px] gap-12 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[1.05fr_0.95fr] lg:items-center lg:gap-16 lg:px-12 lg:py-28">
        <div>
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            Straw Studio
          </p>
          <h2
            id="studio-teaser-title"
            className="font-display mt-3 text-4xl font-medium leading-[1.02] sm:text-5xl lg:text-[56px]"
          >
            Imagine it in straw.
          </h2>
          <p className="mt-5 max-w-xl text-sm leading-relaxed text-muted-foreground sm:text-base">
            Type a single image — a crane at dawn, a mountain in mist, a peony in bloom — and watch
            Straw Studio interpret it as wheat-straw marquetry. In a few seconds you can see your
            idea rendered in golden inlay, and imagine it on your own wall.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Button asChild size="lg" className="rounded-full">
              <Link to="/studio">
                Open Straw Studio
                <Sparkles />
              </Link>
            </Button>
            <Link
              to="/heritage#process"
              className="group inline-flex items-center gap-2 text-sm font-medium text-foreground underline-offset-4 transition-colors hover:text-primary hover:underline"
            >
              Learn how inlay works
              <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
            </Link>
          </div>
        </div>

        <figure className="relative">
          <div className="overflow-hidden rounded-lg border border-border bg-card p-2 shadow-md sm:p-3">
            <Image
              src={STORE_IMAGES.strawMacro}
              alt="Golden wheat-straw strips arranged into a fine decorative pattern"
              sizes="(max-width: 1024px) 100vw, 44vw"
              className="aspect-[4/3] w-full rounded-sm object-cover"
            />
          </div>
          <EditionPlaque
            index="Straw Studio"
            title="From prompt to inlay"
            meta="Text-to-straw preview · try any motif"
            className="absolute -bottom-5 right-4 hidden max-w-[230px] sm:block"
          />
        </figure>
      </div>
    </section>
  );
};

export default StudioTeaser;
