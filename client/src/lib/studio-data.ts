/**
 * Curated straw-work looks used by Straw Studio.
 * Image paths mirror the artworks in the Golden Stalk collection so every
 * preview links back to a real product page.
 */
import { localImage } from './local-images';

export interface StudioLook {
  slug: string;
  title: string;
  imageUrl: string;
  productSlug: string;
  keywords: string[];
  mood: string;
  description: string;
}

export const STUDIO_LOOKS: StudioLook[] = [
  {
    slug: 'crane-at-dawn',
    title: 'Crane at Dawn',
    imageUrl: localImage('crane-at-dawn.jpg'),
    productSlug: 'crane-at-dawn',
    keywords: ['crane', 'dawn', 'reed', 'bird', 'mist', 'gold'],
    mood: 'Golden Hour',
    description:
      'A crane lifts through reed mist as the first straw-gold light breaks over the marsh.',
  },
  {
    slug: 'tiger-in-tall-grass',
    title: 'Tiger in Tall Grass',
    imageUrl: localImage('tiger-in-tall-grass.jpg'),
    productSlug: 'tiger-in-tall-grass',
    keywords: ['tiger', 'cat', 'grass', 'amber', 'animal'],
    mood: 'Golden Hour',
    description:
      'Amber stalks part around a watching tiger, every stripe inlaid in burnished fibre.',
  },
  {
    slug: 'peony-in-full-bloom',
    title: 'Peony in Full Bloom',
    imageUrl: localImage('peony-in-full-bloom.jpg'),
    productSlug: 'peony-in-full-bloom',
    keywords: ['peony', 'flower', 'bloom', 'botanical', 'pink', 'coral'],
    mood: 'Botanical',
    description:
      'Coral and blush petals unfurl in layered straw, each edge pressed to catch the light.',
  },
  {
    slug: 'heron-and-moon',
    title: 'Heron & Moon',
    imageUrl: localImage('heron-and-moon.jpg'),
    productSlug: 'heron-and-moon',
    keywords: ['heron', 'moon', 'night', 'bird', 'indigo'],
    mood: 'Ink & Gold',
    description:
      'A heron holds still beneath a pale moon, dark indigo reeds framing the night.',
  },
  {
    slug: 'koi-and-lotus',
    title: 'Koi & Lotus',
    imageUrl: localImage('koi-and-lotus.jpg'),
    productSlug: 'koi-and-lotus',
    keywords: ['koi', 'fish', 'lotus', 'pond', 'water'],
    mood: 'Botanical',
    description:
      'Two koi turn through lotus shadows, their scales woven in warm, glinting gold.',
  },
  {
    slug: 'mountain-mist-no-3',
    title: 'Mountain Mist No. 3',
    imageUrl: localImage('mountain-mist-no-3.jpg'),
    productSlug: 'mountain-mist-no-3',
    keywords: ['mountain', 'mist', 'landscape', 'ridge', 'ink'],
    mood: 'Minimal',
    description:
      'Layered ridges fade into a quiet mist, reduced to ink-dark lines and bare straw.',
  },
  {
    slug: 'bamboo-and-sparrow',
    title: 'Bamboo & Sparrow',
    imageUrl: localImage('bamboo-and-sparrow.jpg'),
    productSlug: 'bamboo-and-sparrow',
    keywords: ['bamboo', 'sparrow', 'green', 'branch', 'bird'],
    mood: 'Botanical',
    description:
      'A sparrow rests on a bamboo stem, green blades inlaid against a warm paper sky.',
  },
  {
    slug: 'crimson-dragon',
    title: 'Crimson Dragon',
    imageUrl: localImage('crimson-dragon.jpg'),
    productSlug: 'crimson-dragon',
    keywords: ['dragon', 'red', 'cloud', 'vermilion', 'myth'],
    mood: 'Ink & Gold',
    description:
      'A vermilion dragon coils through cloud scrolls, its mane cut from dyed crimson straw.',
  },
  {
    slug: 'persimmon-branch',
    title: 'Persimmon Branch',
    imageUrl: localImage('persimmon-branch.jpg'),
    productSlug: 'persimmon-branch',
    keywords: ['persimmon', 'autumn', 'fruit', 'branch', 'orange'],
    mood: 'Golden Hour',
    description:
      'Ripe persimmons hang on a bare branch, orange discs glowing against autumn dusk.',
  },
  {
    slug: 'harvest-moon',
    title: 'Harvest Moon',
    imageUrl: localImage('harvest-moon.jpg'),
    productSlug: 'harvest-moon',
    keywords: ['moon', 'abstract', 'circle', 'arc', 'geometric', 'harvest'],
    mood: 'Minimal',
    description:
      'A single straw-gold circle arcs over harvest fields, geometry pared back to the essentials.',
  },
];
