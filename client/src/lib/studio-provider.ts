import { STUDIO_LOOKS, type StudioLook } from './studio-data';

export type StudioStyle = 'golden_hour' | 'ink_gold' | 'botanical' | 'minimal';
export type StudioAspect = 'portrait' | 'square' | 'landscape';

export interface StudioRequest {
  prompt: string;
  style: StudioStyle;
  aspect: StudioAspect;
}

export interface StudioResult {
  id: string;
  title: string;
  imageUrl: string;
  productSlug: string;
  mood: string;
  style: StudioStyle;
  prompt: string;
  description: string;
}

export interface StudioStyleOption {
  value: StudioStyle;
  label: string;
}

export interface StudioAspectOption {
  value: StudioAspect;
  label: string;
  ratioLabel: string;
  frameClass: string;
}

export const STUDIO_STYLE_MOODS: Record<StudioStyle, string> = {
  golden_hour: 'Golden Hour',
  ink_gold: 'Ink & Gold',
  botanical: 'Botanical',
  minimal: 'Minimal',
};

export const STUDIO_STYLE_OPTIONS: StudioStyleOption[] = [
  { value: 'golden_hour', label: 'Golden Hour' },
  { value: 'ink_gold', label: 'Ink & Gold' },
  { value: 'botanical', label: 'Botanical' },
  { value: 'minimal', label: 'Minimal' },
];

export const STUDIO_ASPECT_OPTIONS: StudioAspectOption[] = [
  { value: 'portrait', label: 'Portrait', ratioLabel: '4:5', frameClass: 'aspect-[4/5]' },
  { value: 'square', label: 'Square', ratioLabel: '1:1', frameClass: 'aspect-square' },
  { value: 'landscape', label: 'Landscape', ratioLabel: '16:9', frameClass: 'aspect-video' },
];

export function getAspectOption(aspect: StudioAspect): StudioAspectOption {
  return STUDIO_ASPECT_OPTIONS.find((option) => option.value === aspect) ?? STUDIO_ASPECT_OPTIONS[0];
}

const STYLE_AFFINITY: Record<StudioStyle, string[]> = {
  golden_hour: ['dawn', 'gold', 'amber', 'orange', 'autumn', 'sunset'],
  ink_gold: ['ink', 'night', 'indigo', 'moon', 'myth', 'red', 'vermilion', 'cloud'],
  botanical: ['flower', 'bloom', 'botanical', 'lotus', 'bamboo', 'green', 'branch', 'peony'],
  minimal: ['abstract', 'circle', 'arc', 'geometric', 'mountain', 'ridge', 'landscape', 'mist'],
};

export const HOUSE_PROMPT = 'A crane rising through dawn mist over golden reeds';
export const HOUSE_STYLE: StudioStyle = 'golden_hour';
export const HOUSE_ASPECT: StudioAspect = 'portrait';

export const SURPRISE_PROMPTS: { prompt: string; style: StudioStyle }[] = [
  { prompt: 'A tiger half-hidden in tall amber grass', style: 'golden_hour' },
  { prompt: 'A heron beneath a full moon on indigo water', style: 'ink_gold' },
  { prompt: 'Peonies and lotus blossoms in full bloom', style: 'botanical' },
  { prompt: 'Mountain ridges fading into soft mist', style: 'minimal' },
  { prompt: 'A crimson dragon coiled through cloud scrolls', style: 'ink_gold' },
  { prompt: 'A sparrow resting on a bamboo branch at dawn', style: 'botanical' },
  { prompt: 'A single harvest moon over geometric fields', style: 'minimal' },
  { prompt: 'Ripe persimmons on a branch in autumn light', style: 'golden_hour' },
];

function tokenizePrompt(prompt: string): string[] {
  return prompt
    .toLowerCase()
    .split(/[^a-z]+/u)
    .filter((token) => token.length > 0);
}

function countKeywordHits(look: StudioLook, tokens: string[]): number {
  return look.keywords.filter((keyword) =>
    tokens.some((token) => token === keyword || token.startsWith(keyword)),
  ).length;
}

function rankLooks(prompt: string, style: StudioStyle): StudioLook[] {
  const tokens = tokenizePrompt(prompt);
  const styleMood = STUDIO_STYLE_MOODS[style];
  const affinity = STYLE_AFFINITY[style];

  const scored = STUDIO_LOOKS.map((look, index) => {
    const hits = countKeywordHits(look, tokens);
    const moodWeight = look.mood === styleMood ? 1 : 0;
    const affinityWeight = look.keywords.filter((keyword) => affinity.includes(keyword)).length;
    return { look, index, hits, weight: moodWeight + affinityWeight };
  });

  scored.sort(
    (a, b) => b.hits - a.hits || b.weight - a.weight || a.index - b.index,
  );

  return scored.map((entry) => entry.look);
}

function buildResults(
  request: StudioRequest,
  ranked: StudioLook[],
  idPrefix: string,
): StudioResult[] {
  const mood = STUDIO_STYLE_MOODS[request.style];
  const prompt = request.prompt.trim();
  return ranked.slice(0, 3).map((look, index) => ({
    id: `${idPrefix}-${index}-${look.slug}`,
    title: look.title,
    imageUrl: look.imageUrl,
    productSlug: look.productSlug,
    mood,
    style: request.style,
    prompt,
    description: look.description,
  }));
}

/**
 * Produces three straw-work interpretations for a prompt.
 *
 * Integration seam: replace this curated matcher with your text-to-image
 * API/SDK call. Keep the StudioRequest -> StudioResult[] shape and the rest of
 * Straw Studio keeps working unchanged when a real provider is wired in.
 */
export async function generateStrawPreview(request: StudioRequest): Promise<StudioResult[]> {
  const delayMs = 1400 + Math.floor(Math.random() * 501);
  await new Promise<void>((resolve) => {
    setTimeout(resolve, delayMs);
  });

  const ranked = rankLooks(request.prompt, request.style);
  return buildResults(request, ranked, `weave-${Date.now()}`);
}

/** Static house examples shown on first load (same matcher, no waiting). */
export const HOUSE_EXAMPLES: StudioResult[] = buildResults(
  { prompt: HOUSE_PROMPT, style: HOUSE_STYLE, aspect: HOUSE_ASPECT },
  rankLooks(HOUSE_PROMPT, HOUSE_STYLE),
  'house-example',
);
