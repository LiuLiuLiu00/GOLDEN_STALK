import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import EditionPlaque from '@client/src/components/store/EditionPlaque';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

interface ProcessStep {
  number: string;
  title: string;
  body: string;
}

const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Harvest',
    body: 'Ripe winter wheat is cut by hand at the end of the season, when the stalks are golden, dry and strong.',
  },
  {
    number: '02',
    title: 'Split',
    body: 'Each stalk is steamed, slit lengthwise and opened flat with a fine blade into paper-thin ribbons.',
  },
  {
    number: '03',
    title: 'Dye',
    body: 'Ribbons are steeped in plant and mineral dyes — gardenia, onion skin, walnut husk — for soft, lasting colour.',
  },
  {
    number: '04',
    title: 'Inlay',
    body: 'Strips are cut to shape and laid one by one onto the panel, building light, shadow and form.',
  },
];

const ProcessPreview: React.FC = () => {
  return (
    <section
      className="relative overflow-hidden bg-gallery text-gallery-foreground"
      aria-labelledby="process-preview-title"
    >
      <div className="straw-rule" />
      <div className="mx-auto grid w-full max-w-[1280px] gap-10 px-5 py-16 sm:px-8 sm:py-24 lg:grid-cols-[0.9fr_1.1fr] lg:items-center lg:gap-16 lg:px-12 lg:py-28">
        <figure className="relative">
          <div className="overflow-hidden rounded-sm border border-gallery-foreground/10">
            <Image
              src={STORE_IMAGES.strawMacro}
              alt="Close-up of golden wheat-straw fibres with fine natural texture"
              sizes="(max-width: 1024px) 100vw, 44vw"
              className="aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
            />
          </div>
          <EditionPlaque
            tone="dark"
            index="Material study"
            title="Wheat straw, split and burnished"
            meta="Natural lustre · no pigment on top"
            className="absolute bottom-4 left-4 hidden max-w-[240px] sm:block"
          />
        </figure>

        <div>
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat">
            <span className="h-px w-6 bg-wheat" aria-hidden="true" />
            The Process
          </p>
          <h2
            id="process-preview-title"
            className="font-display mt-3 text-3xl font-medium leading-tight text-gallery-foreground sm:text-4xl lg:text-[44px]"
          >
            Four hands-on stages behind every piece.
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-gallery-foreground/70 sm:text-base">
            A single work passes through twelve stages from field to frame. These four give the
            craft its character — and every one of them is done by hand.
          </p>

          <ol className="mt-8 grid gap-x-8 gap-y-7 sm:grid-cols-2">
            {PROCESS_STEPS.map((step: ProcessStep) => (
              <li key={step.number} className="border-t border-gallery-foreground/15 pt-4">
                <div className="flex items-baseline gap-3">
                  <span className="tnum text-[11px] text-wheat">{step.number}</span>
                  <h3 className="font-display text-xl font-medium text-gallery-foreground">
                    {step.title}
                  </h3>
                </div>
                <p className="mt-2 text-sm leading-relaxed text-gallery-foreground/70">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>

          <Link
            to="/heritage#process"
            className="group mt-9 inline-flex items-center gap-2 text-sm font-medium text-wheat transition-colors hover:text-gallery-foreground"
          >
            Follow the full process
            <ArrowRight className="size-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>
    </section>
  );
};

export default ProcessPreview;
