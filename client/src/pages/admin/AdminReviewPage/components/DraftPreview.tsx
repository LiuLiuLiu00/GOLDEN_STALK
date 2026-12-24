import React, { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';
import { resolveImageUrl } from '@/lib/local-images';
import { cn } from '@/lib/utils';
import type { AgentDraft } from '@/lib/agent-demo-store';
import { tr } from '@/lib/admin-i18n';

interface DraftPreviewProps {
  draft: AgentDraft;
}

const DraftPreview: React.FC<DraftPreviewProps> = ({ draft }) => {
  const [activeImage, setActiveImage] = useState(draft.images[0] ?? '');

  useEffect(() => {
    setActiveImage(draft.images[0] ?? '');
  }, [draft.id, draft.images]);

  return (
    <div className="mx-auto w-full max-w-[380px]">
      <div className="rounded-[26px] border border-card-border bg-card p-2.5 shadow-sm">
        <div className="overflow-hidden rounded-[18px] bg-white">
          <div className="relative aspect-[3/4] w-full overflow-hidden bg-muted/40">
            {activeImage ? (
              <img
                src={resolveImageUrl(activeImage)}
                alt={draft.title}
                className="size-full object-cover"
              />
            ) : (
              <div className="flex size-full items-center justify-center text-muted-foreground">
                <ImageOff className="size-5" />
              </div>
            )}
            <span className="absolute left-3 top-3 rounded-full bg-black/45 px-2 py-0.5 text-[10px] leading-4 text-white">
              {tr(draft.platform)}
            </span>
          </div>

          <div className="flex items-center gap-2 px-3 pt-2.5">
            {draft.images.map((image) => (
              <button
                key={image}
                type="button"
                onClick={() => setActiveImage(image)}
                className={cn(
                  'size-10 overflow-hidden rounded-md border-2 transition-colors',
                  activeImage === image ? 'border-wheat-deep' : 'border-transparent opacity-70',
                )}
              >
                <img
                  src={resolveImageUrl(image)}
                  alt=""
                  className="size-full object-cover"
                />
              </button>
            ))}
            <span className="tnum ml-auto text-[10px] text-muted-foreground">
              {draft.images.length} {tr('张图')}
            </span>
          </div>

          <div className="px-3.5 pb-4 pt-3">
            <h4 className="text-[15px] font-medium leading-snug text-gray-900">{draft.title}</h4>
            <p className="mt-2 max-h-[210px] overflow-y-auto whitespace-pre-line text-[12px] leading-relaxed text-gray-600">
              {draft.body}
            </p>
            <p className="mt-2 text-[12px] leading-relaxed text-sky-700">
              {draft.tags.join(' ')}
            </p>
            <div className="mt-3 flex items-center justify-between border-t border-gray-100 pt-2.5 text-[11px] text-gray-400">
              <span>{tr('麦秆艺术工坊')}</span>
              <span>{tr('♡ 128 · 收藏')}</span>
            </div>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-muted-foreground">
        {tr('手机端图文预览（示意）')}
      </p>
    </div>
  );
};

export default DraftPreview;
