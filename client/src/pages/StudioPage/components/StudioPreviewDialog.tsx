import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { resolveImageUrl } from '@/lib/local-images';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getAspectOption, type StudioAspect, type StudioResult } from '@/lib/studio-provider';

interface StudioPreviewDialogProps {
  result: StudioResult | null;
  aspect: StudioAspect;
  onClose: () => void;
  onTryAnother: () => void;
}

const StudioPreviewDialog: React.FC<StudioPreviewDialogProps> = ({
  result,
  aspect,
  onClose,
  onTryAnother,
}) => {
  const aspectOption = getAspectOption(aspect);

  return (
    <Dialog
      open={result !== null}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      {result ? (
        <DialogContent
          key={result.id}
          className="max-h-[92vh] max-w-[calc(100%-2rem)] overflow-y-auto border-border bg-card p-5 sm:max-w-3xl sm:p-6"
        >
          <DialogHeader className="pr-6 text-left">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="secondary"
                className="rounded-full border-wheat/70 bg-accent/60 text-[10px] font-medium uppercase tracking-[0.14em] text-accent-foreground"
              >
                {result.mood}
              </Badge>
              <span className="tnum text-[10px] uppercase tracking-[0.2em] text-wheat-deep">
                {aspectOption.label} · {aspectOption.ratioLabel}
              </span>
            </div>
            <DialogTitle className="font-display text-2xl font-medium leading-tight text-foreground sm:text-3xl">
              {result.title}
            </DialogTitle>
            <DialogDescription className="text-[13px] leading-relaxed text-muted-foreground">
              {result.description}
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center overflow-hidden rounded-md bg-gallery p-3 sm:p-4">
            <Image
              src={resolveImageUrl(result.imageUrl)}
              alt={`${result.title} — enlarged wheat-straw artwork preview`}
              sizes="(max-width: 768px) 90vw, 720px"
              className="max-h-[46vh] w-auto max-w-full rounded-sm object-contain"
            />
          </div>

          <div className="space-y-3">
            <div className="rounded-md border border-border bg-background/60 px-3.5 py-3">
              <p className="text-[10px] font-medium uppercase tracking-[0.2em] text-wheat-deep">
                Your prompt
              </p>
              <p className="mt-1.5 break-words text-[13px] italic leading-relaxed text-foreground/80">
                “{result.prompt}”
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-end">
              <Button type="button" variant="outline" onClick={onTryAnother}>
                Try another idea
              </Button>
              <Button asChild>
                <Link to={`/shop/${result.productSlug}`}>
                  View the original work
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
            </div>
          </div>
        </DialogContent>
      ) : null}
    </Dialog>
  );
};

export default StudioPreviewDialog;
