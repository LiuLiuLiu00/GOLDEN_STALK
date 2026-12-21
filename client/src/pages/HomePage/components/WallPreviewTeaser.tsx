import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Button } from '@/components/ui/button';
import { resolveImageUrl } from '@/lib/local-images';
import { ROOM_SCENES, STORE_IMAGES, type RoomScene } from '@client/src/lib/store-constants';
import type { Product } from '@shared/api.interface';

interface WallPreviewTeaserProps {
  artwork: Product | null;
}

const PREVIEW_FEATURES: string[] = [
  'Three room settings — living room, dining room and study',
  'Four frame finishes — natural oak, ebony, brushed brass and float mount',
  'True-to-scale proportions for every listed dimension',
];

const WallPreviewTeaser: React.FC<WallPreviewTeaserProps> = ({ artwork }) => {
  const livingScene = ROOM_SCENES.find((scene: RoomScene) => scene.id === 'living');
  const secondaryScenes = ROOM_SCENES.filter((scene: RoomScene) => scene.id !== 'living');
  const artworkSrc = artwork ? resolveImageUrl(artwork.imageUrl) : STORE_IMAGES.strawMacro;
  const artworkAlt = artwork
    ? `${artwork.name} framed on a living room wall`
    : 'Framed golden wheat-straw texture previewed on a living room wall';
  const previewWidth = livingScene ? livingScene.wallWidth - 2 : 24;
  const previewTop = livingScene
    ? Math.max(4, livingScene.wallY - previewWidth * 1.12)
    : 6;

  return (
    <section className="bg-background py-16 sm:py-24 lg:py-28" aria-labelledby="wall-preview-title">
      <div className="mx-auto w-full max-w-[1280px] px-5 sm:px-8 lg:px-12">
        <div className="grid gap-10 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-16">
          <div>
            {livingScene ? (
              <figure className="relative overflow-hidden rounded-lg border border-border bg-muted shadow-md">
                <div className="relative aspect-video w-full">
                  <Image
                    src={livingScene.imageUrl}
                    alt="A calm living room with a warm neutral wall ready for a wheat-straw artwork"
                    sizes="(max-width: 1024px) 100vw, 58vw"
                    className="h-full w-full object-cover"
                  />
                  <div
                    className="frame-oak absolute aspect-[4/5] p-[3px] shadow-lg sm:p-[5px]"
                    style={{
                      left: `${livingScene.wallX - previewWidth / 2}%`,
                      top: `${previewTop}%`,
                      width: `${previewWidth}%`,
                    }}
                  >
                    <Image
                      src={artworkSrc}
                      alt={artworkAlt}
                      sizes="30vw"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <figcaption className="absolute left-4 top-4 rounded-full bg-gallery/80 px-3 py-1 text-[10px] uppercase tracking-[0.18em] text-gallery-foreground backdrop-blur-sm">
                  {livingScene.label} · scaled preview
                </figcaption>
              </figure>
            ) : null}

            <div className="mt-4 grid grid-cols-2 gap-4">
              {secondaryScenes.map((scene: RoomScene) => (
                <figure
                  key={scene.id}
                  className="overflow-hidden rounded-lg border border-border bg-muted"
                >
                  <Image
                    src={scene.imageUrl}
                    alt={`Wheat-straw artwork shown in a ${scene.label.toLowerCase()} setting`}
                    sizes="(max-width: 1024px) 50vw, 28vw"
                    className="aspect-video w-full object-cover"
                  />
                </figure>
              ))}
            </div>
          </div>

          <div>
            <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.24em] text-wheat-deep">
              <span className="h-px w-6 bg-wheat" aria-hidden="true" />
              On your wall
            </p>
            <h2
              id="wall-preview-title"
              className="font-display mt-3 text-3xl font-medium leading-tight sm:text-4xl lg:text-[44px]"
            >
              See it on your wall before it arrives.
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted-foreground sm:text-base">
              Choose a room, switch frames and adjust the scale. Our live preview shows how the
              piece will sit in a real interior — so you know its presence, proportion and light
              long before it ships.
            </p>

            <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
              {PREVIEW_FEATURES.map((feature: string) => (
                <li key={feature} className="flex items-start gap-3">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-wheat" aria-hidden="true" />
                  <span>{feature}</span>
                </li>
              ))}
            </ul>

            <Button asChild size="lg" className="mt-8 rounded-full">
              <Link to="/shop/crane-at-dawn#wall-preview">
                Preview on your wall
                <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WallPreviewTeaser;
