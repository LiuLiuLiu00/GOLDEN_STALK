import { localImage } from './local-images';

export const STORE_IMAGES = {
  hero: localImage('home-hero.jpg'),
  craftHands: localImage('home-craft-hands.jpg'),
  strawMacro: localImage('home-straw-macro.jpg'),
} as const;

export type RoomSceneId = 'gallery' | 'studio' | 'corporate' | 'living';

export interface RoomScene {
  id: RoomSceneId;
  label: string;
  imageUrl: string;
  wallX: number;
  wallY: number;
  wallWidth: number;
  wallHeight: number;
}

export const ROOM_SCENES: RoomScene[] = [
  {
    id: 'gallery',
    label: 'Gallery',
    imageUrl: localImage('room-gallery.jpg'),
    wallX: 50,
    wallY: 34,
    wallWidth: 25,
    wallHeight: 44,
  },
  {
    id: 'studio',
    label: 'Art studio',
    imageUrl: localImage('room-art-studio.jpg'),
    wallX: 52,
    wallY: 32,
    wallWidth: 24,
    wallHeight: 44,
  },
  {
    id: 'corporate',
    label: 'Corporate lobby',
    imageUrl: localImage('room-corporate-lobby.jpg'),
    wallX: 50,
    wallY: 32,
    wallWidth: 26,
    wallHeight: 44,
  },
  {
    id: 'living',
    label: 'Living room',
    imageUrl: localImage('room-living-room.jpg'),
    wallX: 50,
    wallY: 34,
    wallWidth: 26,
    wallHeight: 44,
  },
];

export type FrameId = 'oak' | 'ebony' | 'brass' | 'float';

export interface FrameOption {
  id: FrameId;
  label: string;
  className: string;
  paddingClassName: string;
}

export const FRAME_OPTIONS: FrameOption[] = [
  {
    id: 'oak',
    label: 'Natural oak',
    className: 'frame-oak',
    paddingClassName: 'p-[5px] sm:p-[9px]',
  },
  {
    id: 'ebony',
    label: 'Ebony',
    className: 'frame-ebony',
    paddingClassName: 'p-[5px] sm:p-[9px]',
  },
  {
    id: 'brass',
    label: 'Brushed brass',
    className: 'frame-brass',
    paddingClassName: 'p-[4px] sm:p-[7px]',
  },
  {
    id: 'float',
    label: 'Float mount',
    className: 'frame-float',
    paddingClassName: 'p-[3px] sm:p-[5px]',
  },
];
