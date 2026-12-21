import React from 'react';
import { cn } from '@/lib/utils';

interface EditionPlaqueProps {
  index?: string;
  title: string;
  meta: string;
  tone?: 'light' | 'dark';
  className?: string;
}

const EditionPlaque: React.FC<EditionPlaqueProps> = ({
  index = 'No. 01',
  title,
  meta,
  tone = 'light',
  className,
}) => {
  return (
    <div
      className={cn(
        'rounded-md border px-3.5 py-2.5 backdrop-blur-md',
        tone === 'light'
          ? 'edition-plaque text-foreground'
          : 'border-gallery-foreground/15 bg-gallery/75 text-gallery-foreground',
        className,
      )}
    >
      <div className="flex items-center gap-2">
        <span
          className={cn(
            'h-px w-4',
            tone === 'light' ? 'bg-wheat-deep' : 'bg-wheat',
          )}
        />
        <span
          className={cn(
            'tnum text-[9px] uppercase tracking-[0.2em]',
            tone === 'light' ? 'text-wheat-deep' : 'text-wheat',
          )}
        >
          {index}
        </span>
      </div>
      <p className="font-display mt-1 text-[15px] font-medium leading-tight">{title}</p>
      <p
        className={cn(
          'tnum mt-1 text-[10px] leading-relaxed',
          tone === 'light' ? 'text-muted-foreground' : 'text-gallery-foreground/60',
        )}
      >
        {meta}
      </p>
    </div>
  );
};

export default EditionPlaque;
