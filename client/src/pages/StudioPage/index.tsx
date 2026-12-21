import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowRight,
  Check,
  Frame,
  Loader2,
  PenLine,
  RefreshCw,
  Shuffle,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { getApiErrorMessage } from '@/lib/api-error';
import { trackEvent } from '@/lib/analytics';
import {
  generateStrawPreview,
  getAspectOption,
  HOUSE_ASPECT,
  HOUSE_EXAMPLES,
  HOUSE_PROMPT,
  HOUSE_STYLE,
  STUDIO_ASPECT_OPTIONS,
  STUDIO_STYLE_OPTIONS,
  SURPRISE_PROMPTS,
  type StudioAspect,
  type StudioResult,
  type StudioStyle,
} from '@/lib/studio-provider';
import StudioResultCard from './components/StudioResultCard';
import StudioResultSkeleton from './components/StudioResultSkeleton';
import StudioPreviewDialog from './components/StudioPreviewDialog';

const PROMPT_MAX_LENGTH = 300;

const WEAVING_STAGES: { title: string; detail: string }[] = [
  { title: 'Selecting straw fibres', detail: 'Choosing stalks by tone, sheen and grain.' },
  { title: 'Dyeing in mineral tones', detail: 'Steeping fibres in warm earth pigments.' },
  { title: 'Inlaying the final strands', detail: 'Setting each sliver into its place.' },
];

const STAGE_DELAYS_MS = [450, 950];

const HOW_IT_WORKS: { title: string; description: string; icon: LucideIcon }[] = [
  {
    title: 'Describe',
    description:
      'Tell the studio what you see — a heron at dusk, a branch of persimmons, a quiet ridge of mist.',
    icon: PenLine,
  },
  {
    title: 'Preview',
    description:
      'We return three interpretations from the house collection, matched to your motif, style and format.',
    icon: Sparkles,
  },
  {
    title: 'Commission',
    description:
      'Love one? Follow it to the original work, or ask the atelier about a bespoke commission in the same spirit.',
    icon: Frame,
  },
];

const StudioPage: React.FC = () => {
  const reduceMotion = useReducedMotion() ?? false;

  const [prompt, setPrompt] = useState<string>(HOUSE_PROMPT);
  const [style, setStyle] = useState<StudioStyle>(HOUSE_STYLE);
  const [aspect, setAspect] = useState<StudioAspect>(HOUSE_ASPECT);
  const [results, setResults] = useState<StudioResult[]>(HOUSE_EXAMPLES);
  const [isExample, setIsExample] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);
  const [promptError, setPromptError] = useState<string | null>(null);
  const [activeResult, setActiveResult] = useState<StudioResult | null>(null);

  const timersRef = useRef<number[]>([]);
  const requestIdRef = useRef<number>(0);
  const promptRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      timersRef.current.forEach((timer) => window.clearTimeout(timer));
      timersRef.current = [];
    };
  }, []);

  const clearStageTimers = (): void => {
    timersRef.current.forEach((timer) => window.clearTimeout(timer));
    timersRef.current = [];
  };

  const runWeave = async (): Promise<void> => {
    const trimmedPrompt = prompt.trim();
    if (!trimmedPrompt) {
      setPromptError('Describe a motif to weave — even a few words will do.');
      return;
    }

    clearStageTimers();
    const requestId = requestIdRef.current + 1;
    requestIdRef.current = requestId;
    setPromptError(null);
    setError(null);
    setIsLoading(true);
    setStageIndex(0);

    timersRef.current = STAGE_DELAYS_MS.map((delay, index) =>
      window.setTimeout(() => {
        if (requestIdRef.current === requestId) {
          setStageIndex(index + 1);
        }
      }, delay),
    );

    try {
      const nextResults = await generateStrawPreview({ prompt: trimmedPrompt, style, aspect });
      if (requestIdRef.current !== requestId) return;
      setResults(nextResults);
      setIsExample(false);
      void trackEvent('studio_generate', {
        pagePath: '/studio',
        pageTitle: 'Straw Studio',
        metadata: { resultCount: nextResults.length },
      });
    } catch (caught) {
      if (requestIdRef.current !== requestId) return;
      setError(getApiErrorMessage(caught, 'The studio could not complete this weave. Please try again.'));
    } finally {
      if (requestIdRef.current === requestId) {
        clearStageTimers();
        setIsLoading(false);
      }
    }
  };

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    void runWeave();
  };

  const handlePromptChange = (event: React.ChangeEvent<HTMLTextAreaElement>): void => {
    const nextValue = event.target.value;
    setPrompt(nextValue);
    if (promptError && nextValue.trim()) {
      setPromptError(null);
    }
  };

  const handleSurprise = (): void => {
    const currentIndex = SURPRISE_PROMPTS.findIndex((item) => item.prompt === prompt);
    const nextIndex =
      currentIndex >= 0
        ? (currentIndex + 1 + Math.floor(Math.random() * (SURPRISE_PROMPTS.length - 1))) %
          SURPRISE_PROMPTS.length
        : Math.floor(Math.random() * SURPRISE_PROMPTS.length);
    const pick = SURPRISE_PROMPTS[nextIndex];
    setPrompt(pick.prompt);
    setStyle(pick.style);
    setPromptError(null);
  };

  const aspectOption = getAspectOption(aspect);
  const resultsKey = isExample ? 'house' : results[0]?.id ?? 'result';

  return (
    <div className="bg-background">
      <section className="relative overflow-hidden bg-gallery text-gallery-foreground">
        <div className="gallery-vignette pointer-events-none absolute inset-0" aria-hidden="true" />
        <div className="relative mx-auto w-full max-w-[1280px] px-5 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
          <p className="flex items-center gap-3 text-[11px] font-medium uppercase tracking-[0.26em] text-wheat">
            <span className="h-px w-8 bg-wheat" aria-hidden="true" />
            Straw Studio
          </p>
          <h1 className="font-display mt-5 max-w-3xl text-[clamp(2.75rem,7vw,5.5rem)] font-medium leading-[0.95] tracking-[-0.03em] text-gallery-foreground">
            Imagine it in straw.
          </h1>
          <p className="mt-6 max-w-xl text-base leading-relaxed text-gallery-foreground/70">
            Describe a motif in a few words and watch it reimagined in golden wheat-straw. A curated
            preview of how your idea could be translated into straw.
          </p>
        </div>
        <div className="straw-rule relative" />
      </section>

      <section className="mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-8 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
          <form
            onSubmit={handleSubmit}
            noValidate
            className="h-fit rounded-lg border border-border bg-card p-5 shadow-sm sm:p-6 lg:sticky lg:top-28"
            aria-label="Straw Studio prompt"
          >
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-xl font-medium text-foreground">
                Compose your vision
              </h2>
              <span className="tnum text-[11px] text-muted-foreground">
                {prompt.length}/{PROMPT_MAX_LENGTH}
              </span>
            </div>

            <div className="mt-4">
              <Label
                htmlFor="studio-prompt"
                className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground"
              >
                Your motif
              </Label>
              <Textarea
                id="studio-prompt"
                ref={promptRef}
                value={prompt}
                onChange={handlePromptChange}
                maxLength={PROMPT_MAX_LENGTH}
                rows={4}
                disabled={isLoading}
                aria-invalid={promptError ? true : undefined}
                aria-describedby={promptError ? 'studio-prompt-error' : undefined}
                placeholder="A crane rising through dawn mist over golden reeds"
                className="mt-2 min-h-[108px] resize-none bg-background text-[14px] leading-relaxed"
              />
              {promptError ? (
                <p id="studio-prompt-error" role="alert" className="mt-1.5 text-xs text-destructive">
                  {promptError}
                </p>
              ) : (
                <p className="mt-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  One image works best — a subject, a setting and a mood.
                </p>
              )}
            </div>

            <fieldset className="mt-5">
              <legend className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Style
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {STUDIO_STYLE_OPTIONS.map((option) => {
                  const isActive = style === option.value;
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      size="sm"
                      variant={isActive ? 'default' : 'outline'}
                      aria-pressed={isActive}
                      disabled={isLoading}
                      onClick={() => setStyle(option.value)}
                      className={cn('rounded-full px-3.5 text-[12px]', !isActive && 'text-foreground')}
                    >
                      {option.label}
                    </Button>
                  );
                })}
              </div>
            </fieldset>

            <fieldset className="mt-5">
              <legend className="text-[12px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
                Format
              </legend>
              <div className="mt-2 flex flex-wrap gap-2">
                {STUDIO_ASPECT_OPTIONS.map((option) => {
                  const isActive = aspect === option.value;
                  return (
                    <Button
                      key={option.value}
                      type="button"
                      size="sm"
                      variant={isActive ? 'default' : 'outline'}
                      aria-pressed={isActive}
                      disabled={isLoading}
                      onClick={() => setAspect(option.value)}
                      className={cn('rounded-full px-3.5 text-[12px]', !isActive && 'text-foreground')}
                    >
                      {option.label}
                      <span className="tnum text-[10px] opacity-70">{option.ratioLabel}</span>
                    </Button>
                  );
                })}
              </div>
            </fieldset>

            <div className="mt-6 space-y-2.5">
              <Button type="submit" size="lg" disabled={isLoading} className="w-full">
                {isLoading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Weaving…
                  </>
                ) : (
                  <>
                    <Sparkles className="size-4" aria-hidden="true" />
                    Weave the vision
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={handleSurprise}
                disabled={isLoading}
                className="w-full"
              >
                <Shuffle className="size-4" aria-hidden="true" />
                Surprise me
              </Button>
            </div>

            <p className="mt-4 flex items-center gap-2 text-[11px] text-muted-foreground">
              <span className="h-px w-4 bg-wheat" aria-hidden="true" />
              3 interpretations · curated preview
            </p>
          </form>

          <div className="min-w-0">
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <div>
                <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-primary/80">
                  {isExample ? 'From the house collection' : 'Your interpretations'}
                </p>
                <h2 className="font-display mt-1 text-2xl font-medium text-foreground">
                  {isExample ? 'Example results' : 'Three ways it could be woven'}
                </h2>
              </div>
              <span className="tnum rounded-full border border-border bg-card px-3 py-1 text-[10px] uppercase tracking-[0.16em] text-muted-foreground">
                {aspectOption.label} · {aspectOption.ratioLabel}
              </span>
            </div>

            <AnimatePresence mode="wait" initial={false}>
              {isLoading ? (
                <motion.div
                  key="studio-loading"
                  initial={reduceMotion ? false : { opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25 }}
                  className="space-y-5"
                >
                  <div
                    className="rounded-lg border border-border bg-card p-4 sm:p-5"
                    aria-live="polite"
                  >
                    <p className="text-[11px] font-medium uppercase tracking-[0.2em] text-wheat-deep">
                      Weaving your vision
                    </p>
                    <ol className="mt-3 space-y-2.5">
                      {WEAVING_STAGES.map((stage, index) => {
                        const stageState =
                          index < stageIndex ? 'done' : index === stageIndex ? 'active' : 'upcoming';
                        return (
                          <li key={stage.title} className="flex items-start gap-3">
                            <span
                              className={cn(
                                'mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border text-[10px]',
                                stageState === 'done' && 'border-primary bg-primary text-primary-foreground',
                                stageState === 'active' &&
                                  'border-wheat bg-accent text-accent-foreground',
                                stageState === 'upcoming' &&
                                  'border-border bg-background text-muted-foreground',
                              )}
                              aria-hidden="true"
                            >
                              {stageState === 'done' ? (
                                <Check className="size-3" />
                              ) : stageState === 'active' ? (
                                <Loader2 className="size-3 animate-spin" />
                              ) : (
                                <span className="tnum">{index + 1}</span>
                              )}
                            </span>
                            <div className="min-w-0">
                              <p
                                className={cn(
                                  'text-[13px] font-medium',
                                  stageState === 'upcoming'
                                    ? 'text-muted-foreground'
                                    : 'text-foreground',
                                )}
                              >
                                {stage.title}
                              </p>
                              {stageState === 'active' ? (
                                <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">
                                  {stage.detail}
                                </p>
                              ) : null}
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </div>
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {[0, 1, 2].map((slot) => (
                      <StudioResultSkeleton key={slot} aspect={aspect} />
                    ))}
                  </div>
                </motion.div>
              ) : error ? (
                <motion.div
                  key="studio-error"
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.3, ease: 'easeOut' }}
                >
                  <div
                    role="alert"
                    className="rounded-lg border border-destructive/30 bg-destructive/5 p-5 sm:p-6"
                  >
                    <p className="font-display text-lg font-medium text-foreground">
                      The weave could not be completed
                    </p>
                    <p className="mt-1.5 text-[13px] leading-relaxed text-muted-foreground">
                      {error}
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-4"
                      onClick={() => void runWeave()}
                    >
                      <RefreshCw className="size-4" aria-hidden="true" />
                      Try again
                    </Button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key={`studio-results-${resultsKey}`}
                  initial={reduceMotion ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
                >
                  <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                    {results.map((result, index) => (
                      <motion.div
                        key={result.id}
                        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: reduceMotion ? 0 : 0.4,
                          delay: reduceMotion ? 0 : index * 0.08,
                          ease: 'easeOut',
                        }}
                        className="h-full"
                      >
                        <StudioResultCard
                          result={result}
                          aspect={aspect}
                          isExample={isExample}
                          onOpen={setActiveResult}
                        />
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-card/60">
        <div className="mx-auto w-full max-w-[1280px] px-5 py-14 sm:px-8 sm:py-16 lg:px-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary/80">
                How it works
              </p>
              <h2 className="font-display mt-2 text-3xl font-medium text-foreground sm:text-4xl">
                From a few words to a woven vision.
              </h2>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-1.5 text-[13px] font-medium text-primary transition-colors hover:text-primary/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              Explore the collection
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {HOW_IT_WORKS.map((step, index) => {
              const Icon = step.icon;
              return (
                <li key={step.title} className="rounded-lg border border-border bg-card p-5 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="flex size-10 items-center justify-center rounded-full bg-accent text-accent-foreground">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="tnum text-[11px] uppercase tracking-[0.2em] text-wheat-deep">
                      Step {String(index + 1).padStart(2, '0')}
                    </span>
                  </div>
                  <h3 className="font-display mt-4 text-xl font-medium text-foreground">
                    {step.title}
                  </h3>
                  <p className="mt-2 text-[13px] leading-relaxed text-muted-foreground">
                    {step.description}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      </section>

      <StudioPreviewDialog
        result={activeResult}
        aspect={aspect}
        onClose={() => setActiveResult(null)}
        onTryAnother={() => setActiveResult(null)}
      />
    </div>
  );
};

export default StudioPage;
