import React, { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Check, Loader2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import * as analyticsApi from '@client/src/api/analytics';
import {
  getOrCreateVisitorId,
  hasSeenSourceSurvey,
  markSourceSurveyAnswered,
  markSourceSurveySeen,
} from '@client/src/lib/analytics';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import {
  SURVEY_SOURCES,
  SURVEY_SOURCE_LABELS,
  type SurveySource,
} from '@shared/api.interface';
import { cn } from '@/lib/utils';

const PROMPT_DELAY_MS = 1800;
const THANK_YOU_DURATION_MS = 1900;
const PROMPT_PATHS: string[] = ['/', '/shop', '/heritage', '/studio'];

function isDiscoveryPath(pathname: string): boolean {
  return PROMPT_PATHS.includes(pathname) || pathname.startsWith('/shop/');
}

const SourceSurveyPrompt: React.FC = () => {
  const location = useLocation();
  const [visible, setVisible] = useState<boolean>(false);
  const [selected, setSelected] = useState<SurveySource | null>(null);
  const [detail, setDetail] = useState<string>('');
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [error, setError] = useState<string>('');
  const [thankYou, setThankYou] = useState<boolean>(false);
  const hideTimerRef = useRef<number | null>(null);
  const pathRef = useRef<string>(location.pathname);

  pathRef.current = location.pathname;

  useEffect(() => {
    if (!isDiscoveryPath(location.pathname)) return undefined;
    if (hasSeenSourceSurvey()) return undefined;

    const timer = window.setTimeout(() => {
      if (!isDiscoveryPath(pathRef.current)) return;
      if (hasSeenSourceSurvey()) return;
      markSourceSurveySeen();
      setVisible(true);
    }, PROMPT_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [location.pathname]);

  useEffect(() => {
    return () => {
      if (hideTimerRef.current !== null) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (visible && !isDiscoveryPath(location.pathname)) {
      setVisible(false);
    }
  }, [location.pathname, visible]);

  if (!visible) return null;

  const dismiss = () => {
    setVisible(false);
    setError('');
  };

  const submitAnswer = async (sourceKey: SurveySource, otherDetail: string) => {
    if (submitting) return;
    setSubmitting(true);
    setError('');
    try {
      await analyticsApi.submitSourceSurvey({
        visitorId: getOrCreateVisitorId(),
        sourceKey,
        detail: otherDetail.trim() || undefined,
      });
      markSourceSurveyAnswered(sourceKey);
      setThankYou(true);
      hideTimerRef.current = window.setTimeout(() => setVisible(false), THANK_YOU_DURATION_MS);
    } catch (caught) {
      setError(getApiErrorMessage(caught, 'We could not save your answer. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleOption = (sourceKey: SurveySource) => {
    setSelected(sourceKey);
    if (sourceKey !== 'other') {
      void submitAnswer(sourceKey, '');
    }
  };

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-labelledby="source-survey-title"
      className="rise fixed bottom-20 left-4 right-4 z-30 rounded-xl border border-border bg-card p-3.5 shadow-xl sm:bottom-5 sm:left-5 sm:right-auto sm:w-[680px] sm:p-4"
    >
      {thankYou ? (
        <div className="flex items-start gap-3 py-1">
          <span className="mt-0.5 flex size-7 shrink-0 items-center justify-center rounded-full bg-success/15 text-success">
            <Check className="size-4" />
          </span>
          <div>
            <p className="text-sm font-medium text-foreground">Thank you — noted.</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              It helps our atelier understand how collectors find us.
            </p>
          </div>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[9px] font-medium uppercase tracking-[0.2em] text-wheat-deep">
                One quick question · asked once
              </p>
              <h2
                id="source-survey-title"
                className="font-display mt-0.5 text-base font-medium leading-snug text-foreground sm:text-lg"
              >
                How did you first hear about Golden Stalk?
              </h2>
            </div>
            <button
              type="button"
              onClick={dismiss}
              aria-label="Dismiss question"
              className="shrink-0 rounded-full p-1 text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              <X className="size-4" />
            </button>
          </div>

          <div
            className="mt-2.5 grid auto-cols-max grid-flow-col gap-1.5 overflow-x-auto pb-1 sm:grid-flow-row sm:grid-cols-5 sm:overflow-visible sm:pb-0"
            role="group"
            aria-label="Where you heard about us"
          >
            {SURVEY_SOURCES.map((sourceKey: SurveySource) => (
              <button
                key={sourceKey}
                type="button"
                disabled={submitting}
                aria-pressed={selected === sourceKey}
                onClick={() => handleOption(sourceKey)}
                className={cn(
                  'rounded-full border px-3 py-1.5 text-left text-[11px] leading-snug whitespace-nowrap transition-colors disabled:opacity-60 sm:whitespace-normal',
                  selected === sourceKey
                    ? 'border-primary bg-primary text-primary-foreground'
                    : 'border-border bg-background text-foreground/80 hover:border-primary/50 hover:bg-accent',
                )}
              >
                {SURVEY_SOURCE_LABELS[sourceKey]}
              </button>
            ))}
          </div>

          {selected === 'other' ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Input
                aria-label="Tell us where you heard about us"
                placeholder="Tell us where (optional)"
                maxLength={120}
                value={detail}
                onChange={(event: React.ChangeEvent<HTMLInputElement>) => setDetail(event.target.value)}
                disabled={submitting}
                className="h-8 min-w-0 flex-1 text-xs"
              />
              <Button
                type="button"
                size="sm"
                disabled={submitting}
                onClick={() => void submitAnswer('other', detail)}
              >
                {submitting ? <Loader2 className="size-3.5 animate-spin" /> : null}
                Send
              </Button>
            </div>
          ) : null}

          {submitting && selected !== 'other' ? (
            <p className="mt-2 flex items-center gap-1.5 text-[11px] text-muted-foreground">
              <Loader2 className="size-3 animate-spin" />
              Saving your answer…
            </p>
          ) : null}
          {error ? <p className="mt-2 text-[11px] leading-relaxed text-destructive">{error}</p> : null}
        </>
      )}
    </aside>
  );
};

export default SourceSurveyPrompt;
