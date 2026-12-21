import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Expand } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { getAspectOption, type StudioAspect, type StudioResult } from '@/lib/studio-provider';

interface StudioResultCardProps {
  result: StudioResult;
  aspect: StudioAspect;
  isExample?: boolean;
  onOpen: (result: StudioResult) => void;
}

const StudioResultCard: React.FC<StudioResultCardProps> = ({
  result,
  aspect,
  isExample = false,
  onOpen,
}) => {
  const aspectOption = getAspectOption(aspect);

  return (
    <article className="group flex h-full flex-col rounded-lg border border-border bg-card p-3 transition-all duration-500 ease-out hover:-translate-y-1.5 hover:border-primary/40 hover:shadow-lg sm:p-4">
      <button
        type="button"
        onClick={() => onOpen(result)}
        aria-label={`Enlarge preview of ${result.title}`}
        className="relative block w-full overflow-hidden rounded-md bg-gallery p-2 text-left shadow-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card sm:p-2.5"
      >
        <div className={cn('relative overflow-hidden rounded-sm bg-gallery', aspectOption.frameClass)}>
          <Image
            src={resolveImageUrl(result.imageUrl)}
            alt={`${result.title} — wheat-straw artwork interpretation`}
            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 45vw, 25vw"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-gallery/50 via-transparent to-transparent opacity-70 transition-opacity duration-500 group-hover:opacity-90" />
          <span className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-full bg-gallery/80 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-gallery-foreground backdrop-blur-sm">
            <Expand className="size-3" aria-hidden="true" />
            Enlarge
          </span>
        </div>
        {isExample ? (
          <span className="pointer-events-none absolute left-4 top-4 rounded-full bg-background/92 px-2.5 py-1 text-[10px] font-medium uppercase tracking-[0.16em] text-foreground shadow-xs backdrop-blur-sm sm:left-5 sm:top-5">
            Example
          </span>
        ) : null}
      </button>

      <div className="mt-4 flex flex-1 flex-col px-1">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display text-lg font-medium leading-tight text-foreground transition-colors group-hover:text-primary">
            {result.title}
          </h3>
          <Badge
            variant="secondary"
            className="shrink-0 rounded-full border-wheat/70 bg-accent/60 text-[10px] font-medium uppercase tracking-[0.14em] text-accent-foreground"
          >
            {result.mood}
          </Badge>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">{result.description}</p>
        <p className="mt-3 break-words border-l-2 border-wheat pl-2.5 text-[12px] italic leading-relaxed text-foreground/70">
          “{result.prompt}”
        </p>
        <div className="mt-4 flex items-center pt-1">
          <Link
            to={`/shop/${result.productSlug}`}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          >
            View the original work
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
};

export default StudioResultCard;
