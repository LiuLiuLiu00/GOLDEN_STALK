import { localImage } from '@client/src/lib/local-images';
import { STORE_IMAGES } from '@client/src/lib/store-constants';

export interface HistoryEntry {
  id: string;
  era: string;
  title: string;
  caption: string;
  image: string;
  imageAlt: string;
  points: string[];
}

export const HISTORY_ENTRIES: HistoryEntry[] = [
  {
    id: 'han',
    era: 'Han dynasty · 202 BC – AD 220',
    title: 'Origins in the wheat heartland',
    caption: 'Ritual vessel motif',
    image:
      localImage('heritage-history-han-origins.jpg'),
    imageAlt: 'Ancient wheat-straw motif of a sheaf and birds on a carved ritual vessel',
    points: ['Straw pressed and cut for ritual vessels', 'First motifs: sheaves, birds, borders'],
  },
  {
    id: 'tang-song',
    era: 'Tang & Song dynasties · 618 – 1279',
    title: 'Refinement at court',
    caption: 'Court marquetry',
    image:
      localImage('heritage-history-tang-song-court.jpg'),
    imageAlt: 'Fine straw marquetry panel in a Tang-era court setting with silk-like sheen',
    points: ['Silk-like sheen prized by scholars', 'Kaifeng becomes a centre of the art'],
  },
  {
    id: 'ming-qing',
    era: 'Ming & Qing dynasties · 1368 – 1912',
    title: 'A craft carried by families',
    caption: 'Family workshop',
    image:
      localImage('heritage-history-ming-qing-workshop.jpg'),
    imageAlt: 'Straw-woven panel displayed in a temple hall alongside family workshop tools',
    points: ['Works enter temples and scholar homes', 'Techniques passed master to apprentice'],
  },
  {
    id: 'heritage-2008',
    era: '2008',
    title: 'National Intangible Cultural Heritage',
    caption: 'Heritage listing',
    image:
      localImage('heritage-history-2008-heritage.jpg'),
    imageAlt: 'Framed wheat-straw artwork displayed under warm light at a heritage exhibition',
    points: ['Inscribed on China’s national heritage list', 'New attention, new students, new duty'],
  },
  {
    id: 'today',
    era: 'Today · Kaifeng atelier',
    title: 'A living tradition, made for today',
    caption: 'Kaifeng atelier',
    image:
      localImage('heritage-history-today-kaifeng.jpg'),
    imageAlt: 'Artisans of different generations working together at the Kaifeng atelier bench',
    points: ['Senior and younger artisans work side by side', 'Limited editions, every stage by hand'],
  },
];

export interface ProcessStep {
  number: string;
  title: string;
  image: string;
  imageAlt: string;
  body: string;
  tag: string;
}

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Harvest',
    image:
      localImage('heritage-process-01-harvest.jpg'),
    imageAlt: 'Hands harvesting golden ripe wheat stalks in a field at dusk',
    body: 'Cut by hand when the stalks turn gold.',
    tag: 'Late spring',
  },
  {
    number: '02',
    title: 'Select & clean',
    image:
      localImage('heritage-process-02-select-clean.jpg'),
    imageAlt: 'Sorted wheat straw stalks cleaned and laid out by length and colour',
    body: 'Sorted for colour, length and thickness.',
    tag: 'Best stems only',
  },
  {
    number: '03',
    title: 'Steam & split',
    image:
      localImage('heritage-process-03-steam-split.jpg'),
    imageAlt: 'Steamed wheat straw being slit into thin flat ribbons with a fine blade',
    body: 'Steamed, then slit into thin ribbons.',
    tag: '4–5 per stalk',
  },
  {
    number: '04',
    title: 'Natural dye',
    image:
      localImage('heritage-process-04-natural-dye.jpg'),
    imageAlt: 'Straw ribbons steeping in bowls of gardenia, walnut and indigo dyes',
    body: 'Gardenia, walnut, indigo, ochre.',
    tag: 'Plant & mineral',
  },
  {
    number: '05',
    title: 'Flatten & burnish',
    image:
      localImage('heritage-process-05-flatten-burnish.jpg'),
    imageAlt: 'A smooth stone burnishing flattened wheat-straw ribbons to a natural shine',
    body: 'Pressed flat and polished with stone.',
    tag: 'Natural lustre',
  },
  {
    number: '06',
    title: 'Sketch',
    image:
      localImage('heritage-process-06-sketch.jpg'),
    imageAlt: 'A full-scale pencil composition sketch of cranes and reeds on tracing paper',
    body: 'Composition drawn, reversed, transferred.',
    tag: 'Full-scale',
  },
  {
    number: '07',
    title: 'Inlay',
    image: STORE_IMAGES.craftHands,
    imageAlt: 'Artisan hands inlaying golden wheat-straw strips onto a panel with tweezers',
    body: 'Each strip cut and placed with tweezers.',
    tag: 'Strand by strand',
  },
  {
    number: '08',
    title: 'Press & frame',
    image:
      localImage('heritage-process-08-press-frame.jpg'),
    imageAlt: 'Finished straw-strip panel being pressed and set into a wooden frame',
    body: 'Pressed for days, sealed and framed.',
    tag: 'Signed & numbered',
  },
];

export interface AnchorLink {
  label: string;
  href: string;
}

export const SECTION_ANCHORS: AnchorLink[] = [
  { label: 'Meaning', href: '#meaning' },
  { label: 'History', href: '#history' },
  { label: 'Eight steps', href: '#process' },
  { label: 'Care', href: '#care' },
];
