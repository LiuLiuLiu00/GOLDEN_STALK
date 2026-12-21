import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';

const HeritageClosing: React.FC = () => {
  return (
    <section
      className="relative overflow-hidden bg-gallery text-gallery-foreground"
      aria-labelledby="heritage-closing-title"
    >
      <div className="straw-rule" />
      <div className="mx-auto flex w-full max-w-[1280px] flex-col items-center px-5 py-16 text-center sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat">
          <span className="h-px w-6 bg-wheat" aria-hidden="true" />
          Continue the story
        </p>
        <h2
          id="heritage-closing-title"
          className="font-display mt-4 max-w-2xl text-3xl font-medium leading-tight text-gallery-foreground sm:text-4xl lg:text-[44px]"
        >
          Bring the harvest home.
        </h2>
        <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-gallery-foreground/70 sm:text-base">
          Own an original from the Kaifeng atelier, or try an idea in Straw Studio.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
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
            <Link to="/studio">
              Try Straw Studio
              <Sparkles />
            </Link>
          </Button>
        </div>
      </div>
    </section>
  );
};

export default HeritageClosing;
