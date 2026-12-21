import React, { useEffect, useRef, useState } from 'react';
import { Hand, RotateCcw } from 'lucide-react';
import { Image } from '@/components/ui/image';
import { Label } from '@/components/ui/label';
import { resolveImageUrl } from '@/lib/local-images';
import { Slider } from '@/components/ui/slider';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  FRAME_OPTIONS,
  ROOM_SCENES,
  type FrameId,
  type FrameOption,
  type RoomScene,
  type RoomSceneId,
} from '@/lib/store-constants';

const MIN_SCALE = 0.7;
const MAX_SCALE = 1.25;
const SCALE_STEP = 0.05;
/** Height / width ratio of a 4:5 artwork. */
const ARTWORK_HEIGHT_RATIO = 5 / 4;
const STAGE_MARGIN_PX = 16;
const KEYBOARD_STEP = 2;

const DEFAULT_ROOM: RoomScene = ROOM_SCENES[0];
const DEFAULT_FRAME: FrameOption = FRAME_OPTIONS[0];

interface Position {
  x: number;
  y: number;
}

interface DragOrigin {
  pointerX: number;
  pointerY: number;
  posX: number;
  posY: number;
}

interface WallPreviewProps {
  imageUrl: string;
  name: string;
  className?: string;
}

function clampNumber(value: number, min: number, max: number): number {
  if (min > max) return (min + max) / 2;
  return Math.min(Math.max(value, min), max);
}

function clampPosition(
  target: Position,
  widthPct: number,
  stage: HTMLDivElement | null,
): Position {
  if (!stage) return target;
  const rect = stage.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return target;

  const artworkWidthPx = (widthPct / 100) * rect.width;
  const artworkHeightPx = artworkWidthPx * ARTWORK_HEIGHT_RATIO;
  const halfWidthPct = ((artworkWidthPx / 2 + STAGE_MARGIN_PX) / rect.width) * 100;
  const halfHeightPct = ((artworkHeightPx / 2 + STAGE_MARGIN_PX) / rect.height) * 100;

  return {
    x: clampNumber(target.x, halfWidthPct, 100 - halfWidthPct),
    y: clampNumber(target.y, halfHeightPct, 100 - halfHeightPct),
  };
}

const WallPreview: React.FC<WallPreviewProps> = ({ imageUrl, name, className }) => {
  const [roomId, setRoomId] = useState<RoomSceneId>(DEFAULT_ROOM.id);
  const [frameId, setFrameId] = useState<FrameId>(DEFAULT_FRAME.id);
  const [scale, setScale] = useState<number>(1);
  const [position, setPosition] = useState<Position>({
    x: DEFAULT_ROOM.wallX,
    y: DEFAULT_ROOM.wallY,
  });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragOrigin | null>(null);

  useEffect(() => {
    ROOM_SCENES.forEach((room: RoomScene) => {
      const preload = new window.Image();
      preload.src = room.imageUrl;
    });
  }, []);

  const activeRoom: RoomScene =
    ROOM_SCENES.find((room: RoomScene) => room.id === roomId) ?? DEFAULT_ROOM;
  const activeFrame: FrameOption =
    FRAME_OPTIONS.find((frame: FrameOption) => frame.id === frameId) ?? DEFAULT_FRAME;
  const widthPct: number = activeRoom.wallWidth * scale;

  const handleSelectRoom = (room: RoomScene) => {
    setRoomId(room.id);
    setPosition({ x: room.wallX, y: room.wallY });
  };

  const handleScaleChange = (nextScale: number) => {
    const boundedScale = clampNumber(nextScale, MIN_SCALE, MAX_SCALE);
    setScale(boundedScale);
    const nextWidthPct = activeRoom.wallWidth * boundedScale;
    setPosition((previous: Position) =>
      clampPosition(previous, nextWidthPct, stageRef.current),
    );
  };

  const handleReset = () => {
    setScale(1);
    setPosition({ x: activeRoom.wallX, y: activeRoom.wallY });
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      posX: position.x,
      posY: position.y,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage) return;
    const rect = stage.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;

    const deltaX = ((event.clientX - drag.pointerX) / rect.width) * 100;
    const deltaY = ((event.clientY - drag.pointerY) / rect.height) * 100;
    const next = clampPosition(
      { x: drag.posX + deltaX, y: drag.posY + deltaY },
      widthPct,
      stage,
    );
    setPosition(next);
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current === null) return;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragRef.current = null;
    setIsDragging(false);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const step = event.shiftKey ? KEYBOARD_STEP * 2 : KEYBOARD_STEP;
    let deltaX = 0;
    let deltaY = 0;

    switch (event.key) {
      case 'ArrowLeft':
        deltaX = -step;
        break;
      case 'ArrowRight':
        deltaX = step;
        break;
      case 'ArrowUp':
        deltaY = -step;
        break;
      case 'ArrowDown':
        deltaY = step;
        break;
      case 'Home':
        event.preventDefault();
        setPosition({ x: activeRoom.wallX, y: activeRoom.wallY });
        return;
      default:
        return;
    }

    event.preventDefault();
    setPosition((previous: Position) =>
      clampPosition(
        { x: previous.x + deltaX, y: previous.y + deltaY },
        widthPct,
        stageRef.current,
      ),
    );
  };

  return (
    <div className={cn('w-full space-y-7', className)}>
      <div className="max-w-2xl">
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-wheat">
          Wall preview
        </p>
        <h2 className="font-display mt-3 text-3xl font-medium leading-tight text-gallery-foreground sm:text-4xl">
          See {name} in your space
        </h2>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-gallery-foreground/65">
          Picture the piece in a gallery, art studio, corporate lobby or collector&apos;s home.
          Change the frame and adjust its size to see it in situ.
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px] lg:gap-8">
        <div className="min-w-0 space-y-3">
          <div
            ref={stageRef}
            className="relative aspect-[4/3] w-full overflow-hidden rounded-lg bg-gallery shadow-2xl sm:aspect-[16/10]"
          >
            {ROOM_SCENES.map((room: RoomScene) => {
              const isActive = room.id === activeRoom.id;
              return (
                <div
                  key={room.id}
                  aria-hidden={isActive ? undefined : true}
                  className={cn(
                    'absolute inset-0 transition-[opacity,transform] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
                    isActive ? 'scale-100 opacity-100' : 'scale-[1.015] opacity-0',
                  )}
                >
                  <Image
                    src={room.imageUrl}
                    alt={`${room.label} wall scene for previewing ${name}`}
                    sizes="(max-width: 1024px) 100vw, 66vw"
                    loading={room.id === DEFAULT_ROOM.id ? 'eager' : 'lazy'}
                    className="h-full w-full object-cover"
                  />
                </div>
              );
            })}

            <div
              role="application"
              tabIndex={0}
              aria-label={`${name} positioned on the ${activeRoom.label} wall. Drag with a pointer or use the arrow keys to move it.`}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onDragStart={(event: React.DragEvent<HTMLDivElement>) => event.preventDefault()}
              onKeyDown={handleKeyDown}
              style={{
                left: `${position.x}%`,
                top: `${position.y}%`,
                width: `${widthPct}%`,
                transform: 'translate(-50%, -50%)',
              }}
              className={cn(
                'absolute z-10 touch-none select-none rounded-sm outline-none',
                'focus-visible:ring-2 focus-visible:ring-wheat focus-visible:ring-offset-2 focus-visible:ring-offset-gallery',
                isDragging
                  ? 'cursor-grabbing shadow-2xl transition-none'
                  : 'cursor-grab shadow-xl transition-[left,top,width,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:shadow-2xl',
                activeFrame.className,
                activeFrame.paddingClassName,
              )}
            >
              <div
                className="pointer-events-none overflow-hidden rounded-[2px] bg-gallery"
                style={{
                  transform: 'perspective(1200px) rotateY(-1.5deg)',
                  transformOrigin: 'center center',
                }}
              >
                <Image
                  src={resolveImageUrl(imageUrl)}
                  alt={`${name} framed in ${activeFrame.label.toLowerCase()} on the ${activeRoom.label} wall`}
                  sizes="(max-width: 1024px) 30vw, 22vw"
                  draggable={false}
                  className="block aspect-[4/5] h-auto w-full object-cover"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 text-xs text-gallery-foreground/65">
            <p className="flex items-center gap-2">
              <Hand className="size-3.5 shrink-0 text-wheat" aria-hidden="true" />
              Drag the artwork to reposition it on the wall
            </p>
            <p className="tnum">
              {activeRoom.label} · {activeFrame.label}
            </p>
          </div>
        </div>

        <aside className="flex min-w-0 flex-col gap-6 rounded-lg border border-gallery-foreground/15 bg-gallery-foreground/5 p-5 sm:p-6">
          <div>
            <div className="flex items-baseline justify-between gap-2">
              <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-wheat">
                Space
              </p>
              <span className="hidden text-[10px] text-gallery-foreground/45 sm:inline">
                Gallery · Studio · Office · Home
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Space scene">
              {ROOM_SCENES.map((room: RoomScene) => {
                const isActive = room.id === activeRoom.id;
                return (
                  <button
                    key={room.id}
                    type="button"
                    onClick={() => handleSelectRoom(room)}
                    aria-pressed={isActive}
                    aria-label={`Show artwork in the ${room.label}`}
                    className={cn(
                      'group relative min-w-0 overflow-hidden rounded-md border text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wheat',
                      isActive
                        ? 'border-wheat shadow-md'
                        : 'border-gallery-foreground/15 opacity-75 hover:opacity-100',
                    )}
                  >
                    <span className="relative block aspect-[4/3] w-full">
                      <Image
                        src={room.imageUrl}
                        alt=""
                        sizes="120px"
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    </span>
                    <span className="block truncate bg-gallery/85 px-1.5 py-1 text-[10px] font-medium tracking-[0.04em] text-gallery-foreground">
                      {room.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-wheat">Frame</p>
            <div className="mt-3 grid grid-cols-2 gap-2" role="group" aria-label="Frame style">
              {FRAME_OPTIONS.map((frame: FrameOption) => {
                const isActive = frame.id === activeFrame.id;
                return (
                  <button
                    key={frame.id}
                    type="button"
                    onClick={() => setFrameId(frame.id)}
                    aria-pressed={isActive}
                    className={cn(
                      'inline-flex min-w-0 items-center gap-2 rounded-md border px-3 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-wheat',
                      isActive
                        ? 'border-wheat bg-wheat/15 text-gallery-foreground'
                        : 'border-gallery-foreground/15 text-gallery-foreground/75 hover:border-wheat/50 hover:text-gallery-foreground',
                    )}
                  >
                    <span
                      className={cn(
                        'size-3.5 shrink-0 rounded-full border border-gallery-foreground/25',
                        frame.className,
                      )}
                      aria-hidden="true"
                    />
                    <span className="truncate">{frame.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between gap-3">
              <Label
                id="wall-artwork-size-label"
                className="text-xs font-medium text-gallery-foreground"
              >
                Artwork size
              </Label>
              <span className="tnum text-xs text-wheat">{Math.round(scale * 100)}%</span>
            </div>
            <Slider
              className="mt-4"
              min={MIN_SCALE}
              max={MAX_SCALE}
              step={SCALE_STEP}
              value={[scale]}
              onValueChange={(values: number[]) => handleScaleChange(values[0] ?? 1)}
              aria-labelledby="wall-artwork-size-label"
              aria-label="Artwork size"
            />
            <div className="tnum mt-2 flex justify-between text-[10px] text-gallery-foreground/50">
              <span>{Math.round(MIN_SCALE * 100)}%</span>
              <span>{Math.round(MAX_SCALE * 100)}%</span>
            </div>
          </div>

          <div className="flex flex-col gap-3 border-t border-gallery-foreground/15 pt-5">
            <Button
              type="button"
              variant="outline"
              onClick={handleReset}
              className="w-full rounded-full border-gallery-foreground/20 bg-transparent text-gallery-foreground shadow-none hover:bg-gallery-foreground/10"
            >
              <RotateCcw className="size-4" />
              Reset view
            </Button>
            <p className="text-[11px] leading-relaxed text-gallery-foreground/50">
              Previews are indicative — each work is photographed in natural light and arrives
              ready to hang.
            </p>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default WallPreview;
