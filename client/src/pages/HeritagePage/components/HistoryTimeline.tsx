import React from 'react';
import { cn } from '@/lib/utils';
import { Image } from '@/components/ui/image';
import { HISTORY_ENTRIES, type HistoryEntry } from '../content';

const HistoryTimeline: React.FC = () => {
  return (
    <section
      id="history"
      className="scroll-mt-28 border-y border-border bg-muted/50 py-16 sm:py-24 lg:py-28"
      aria-labelledby="history-title"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            History
          </p>
          <h2
            id="history-title"
            className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
          >
            Two thousand years, passed hand to hand.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Sown in the Yellow River plains, kept alive by the people who work it.
          </p>
        </div>

        <ol className="mt-10 space-y-6 sm:mt-14 lg:space-y-8">
          {HISTORY_ENTRIES.map((entry: HistoryEntry, index: number) => {
            const imageOnLeft: boolean = index % 2 === 0;
            return (
              <li key={entry.id}>
                <article className="grid overflow-hidden rounded-md border border-border bg-card lg:grid-cols-2 lg:items-stretch">
                  <div
                    className={cn(
                      'relative',
                      imageOnLeft ? 'lg:order-1' : 'lg:order-2',
                    )}
                  >
                    <Image
                      src={entry.image}
                      alt={entry.imageAlt}
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      loading="lazy"
                      className="aspect-[4/3] h-full w-full object-cover"
                    />
                    <span className="tnum absolute left-4 top-4 rounded-full bg-gallery/80 px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-wheat backdrop-blur-sm">
                      {entry.caption}
                    </span>
                  </div>
                  <div
                    className={cn(
                      'flex flex-col justify-center p-5 sm:p-8 lg:p-10',
                      imageOnLeft ? 'lg:order-2' : 'lg:order-1',
                    )}
                  >
                    <p className="tnum text-[11px] uppercase tracking-[0.18em] text-wheat-deep">
                      {entry.era}
                    </p>
                    <h3 className="font-display mt-2 text-2xl font-medium leading-tight text-foreground sm:text-[28px]">
                      {entry.title}
                    </h3>
                    <ul className="mt-4 space-y-2">
                      {entry.points.map((point: string) => (
                        <li
                          key={point}
                          className="flex items-start gap-3 text-sm leading-relaxed text-muted-foreground sm:text-base"
                        >
                          <span
                            className="mt-2.5 h-px w-3 shrink-0 bg-wheat-deep"
                            aria-hidden="true"
                          />
                          {point}
                        </li>
                      ))}
                    </ul>
                  </div>
                </article>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
};

export default HistoryTimeline;
