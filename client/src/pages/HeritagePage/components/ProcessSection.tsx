import React from 'react';
import { Image } from '@/components/ui/image';
import { PROCESS_STEPS, type ProcessStep } from '../content';

const ProcessSection: React.FC = () => {
  return (
    <section
      id="process"
      className="relative scroll-mt-28 overflow-hidden bg-gallery text-gallery-foreground"
      aria-labelledby="process-title"
    >
      <div className="straw-rule" />
      <div className="mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-24 lg:px-12 lg:py-28">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            Process
          </p>
          <h2
            id="process-title"
            className="font-display mt-3 text-3xl font-medium leading-tight text-gallery-foreground sm:text-4xl lg:text-[44px]"
          >
            Eight stages at the bench.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-gallery-foreground/70 sm:text-base">
            From field to frame, almost entirely by hand.
          </p>
        </div>

        <div className="straw-rule mt-10 opacity-60" />

        <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:gap-8 xl:grid-cols-4">
          {PROCESS_STEPS.map((step: ProcessStep) => (
            <li key={step.number}>
              <article className="flex h-full flex-col overflow-hidden rounded-md border border-gallery-foreground/15 bg-gallery-foreground/5">
                <Image
                  src={step.image}
                  alt={step.imageAlt}
                  sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 25vw"
                  loading="lazy"
                  className="aspect-[4/3] w-full object-cover"
                />
                <div className="flex flex-1 flex-col p-5">
                  <div className="flex items-center gap-3">
                    <span className="tnum text-xs text-wheat">{step.number}</span>
                    <span className="h-px flex-1 bg-gallery-foreground/15" aria-hidden="true" />
                    <span className="rounded-full border border-gallery-foreground/20 px-2.5 py-0.5 text-[10px] uppercase tracking-[0.14em] text-gallery-foreground/70">
                      {step.tag}
                    </span>
                  </div>
                  <h3 className="font-display mt-3 text-xl font-medium leading-tight text-gallery-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-gallery-foreground/70">
                    {step.body}
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
};

export default ProcessSection;
