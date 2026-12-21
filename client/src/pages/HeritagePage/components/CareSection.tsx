import React from 'react';
import { Ban, Brush, Droplets, Ruler, ShieldCheck, Sun, type LucideIcon } from 'lucide-react';

interface CareItem {
  icon: LucideIcon;
  title: string;
  body: string;
}

const CARE_ITEMS: CareItem[] = [
  {
    icon: Sun,
    title: 'Avoid direct sunlight',
    body: 'Keep away from south-facing windows and strong lamps; UV fades natural dyes.',
  },
  {
    icon: Droplets,
    title: 'Keep it dry',
    body: 'No bathrooms, kitchens or damp walls. Humidity can lift the inlay.',
  },
  {
    icon: Brush,
    title: 'Dust with a dry soft brush',
    body: 'Brush lightly along the straw once a season. Never rub or press.',
  },
  {
    icon: Ban,
    title: 'No water, no cleaners',
    body: 'Never spray or use solvents. They dull the sheen and stain the straw.',
  },
  {
    icon: ShieldCheck,
    title: 'Framed behind museum glass',
    body: 'The glazing shields the raised inlay. Leave it in place.',
  },
  {
    icon: Ruler,
    title: 'Hang at eye level',
    body: 'Centre about 150 cm from the floor, on two hooks rated 3–5 kg.',
  },
];

const CareSection: React.FC = () => {
  return (
    <section
      id="care"
      className="scroll-mt-28 border-t border-border bg-background py-16 sm:py-24 lg:py-28"
      aria-labelledby="care-title"
    >
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="max-w-2xl">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            Care &amp; Hanging
          </p>
          <h2
            id="care-title"
            className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
          >
            A quiet corner, kept well.
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
            Wheat straw is a natural material. Treated gently, a framed piece keeps its lustre for
            generations.
          </p>
        </div>

        <div className="mt-10 grid gap-5 sm:mt-12 sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {CARE_ITEMS.map((item: CareItem) => {
            const Icon = item.icon;
            return (
              <div
                key={item.title}
                className="rounded-md border border-border bg-card p-5 sm:p-6"
              >
                <span className="inline-flex size-9 items-center justify-center rounded-full bg-accent text-primary">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="font-display mt-3 text-xl font-medium text-foreground">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{item.body}</p>
              </div>
            );
          })}
        </div>

        <div className="mt-8 border-l-2 border-wheat bg-accent/50 py-4 pl-5 pr-5 text-sm leading-relaxed text-foreground sm:mt-10 sm:pl-6">
          <span className="font-medium">Hanging tip · </span>
          Hold the frame at both sides when lifting it onto the hooks, and avoid spots above a
          fireplace or radiator.
        </div>
      </div>
    </section>
  );
};

export default CareSection;
