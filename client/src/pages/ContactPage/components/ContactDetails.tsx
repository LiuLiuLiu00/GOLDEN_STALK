import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  MapPin,
  Newspaper,
  PackageCheck,
  PenTool,
  type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import EditionPlaque from '@/components/store/EditionPlaque';
import { STORE_IMAGES } from '@client/src/lib/store-constants';
import { CONTACT_EMAIL } from '@shared/api.interface';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';

interface ContactNote {
  icon: LucideIcon;
  title: string;
  detail: string;
}

const CONTACT_NOTES: ContactNote[] = [
  {
    icon: PenTool,
    title: 'Commissions',
    detail:
      'Share the motif, scale and setting — we reply with sketches, timing and a quote.',
  },
  {
    icon: PackageCheck,
    title: 'Order support',
    detail:
      'Include your order number and we will follow the shipment with you until it arrives.',
  },
  {
    icon: Newspaper,
    title: 'Press & collaboration',
    detail:
      'Tell us about your publication or project, and the deadline you are working to.',
  },
];

const COPY_RESET_MS = 2200;

const ContactDetails: React.FC = () => {
  const [copied, setCopied] = useState<boolean>(false);
  const resetTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
    };
  }, []);

  const handleCopyEmail = async (): Promise<void> => {
    if (typeof navigator === 'undefined' || !navigator.clipboard) {
      toast.error('Copy failed — please select the email address.');
      return;
    }
    try {
      await navigator.clipboard.writeText(CONTACT_EMAIL);
      toast.success('Email copied');
      setCopied(true);
      if (resetTimerRef.current !== null) {
        window.clearTimeout(resetTimerRef.current);
      }
      resetTimerRef.current = window.setTimeout(() => {
        setCopied(false);
        resetTimerRef.current = null;
      }, COPY_RESET_MS);
    } catch {
      toast.error('Copy failed — please select the email address.');
    }
  };

  return (
    <section className="min-w-0" aria-labelledby="contact-details-title">
      <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
        <span className="h-px w-6 bg-wheat" aria-hidden="true" />
        Direct line
      </p>
      <h2
        id="contact-details-title"
        className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl"
      >
        The studio inbox
      </h2>
      <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
        Write to us about a work in the collection, a bespoke commission, an order in
        progress, or a story you would like to tell. Every enquiry — including press and
        collaboration requests — is read by the atelier itself.
      </p>

      <div className="mt-8 border-y border-border py-5">
        <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-muted-foreground">
          Email
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-3">
          <UniversalLink
            to={`mailto:${CONTACT_EMAIL}`}
            className="font-display break-all text-2xl font-medium text-primary underline-offset-4 transition-colors hover:text-foreground hover:underline sm:text-[28px]"
          >
            {CONTACT_EMAIL}
          </UniversalLink>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              void handleCopyEmail();
            }}
            aria-label={`Copy email address ${CONTACT_EMAIL}`}
          >
            {copied ? (
              <Check className="size-4 text-success" aria-hidden="true" />
            ) : (
              <Copy className="size-4" aria-hidden="true" />
            )}
            Copy email
          </Button>
        </div>
      </div>

      <dl className="mt-6 grid gap-5 sm:grid-cols-2">
        <div className="flex gap-3">
          <MapPin className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Studio
            </dt>
            <dd className="mt-1 text-sm text-foreground">Kaifeng, Henan, China</dd>
          </div>
        </div>
        <div className="flex gap-3">
          <Clock className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-[0.18em] text-muted-foreground">
              Reply time
            </dt>
            <dd className="mt-1 text-sm text-foreground">
              Replies within two business days, Mon–Fri · 9:00–18:00 CST
            </dd>
          </div>
        </div>
      </dl>

      <ul className="mt-8 divide-y divide-border border-y border-border">
        {CONTACT_NOTES.map((note: ContactNote) => {
          const NoteIcon = note.icon;
          return (
            <li key={note.title} className="flex gap-4 py-4">
              <span
                className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full border border-wheat-deep/30 bg-accent text-primary"
                aria-hidden="true"
              >
                <NoteIcon className="size-4" />
              </span>
              <div className="min-w-0">
                <h3 className="font-display text-base font-medium text-foreground">
                  {note.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
                  {note.detail}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <figure className="relative mt-8 overflow-hidden rounded-lg border border-border shadow-md">
        <Image
          src={STORE_IMAGES.craftHands}
          alt="Artisan hands inlaying golden wheat-straw strands at the Kaifeng atelier"
          sizes="(max-width: 1024px) 100vw, 42vw"
          className="aspect-[4/3] w-full object-cover"
        />
        <EditionPlaque
          index="Atelier · No. 01"
          title="Hands at the workbench"
          meta="Kaifeng, Henan · wheat-straw inlay"
          className="absolute bottom-3 left-3 max-w-[calc(100%_-_1.5rem)] sm:bottom-4 sm:left-4"
        />
      </figure>
    </section>
  );
};

export default ContactDetails;
