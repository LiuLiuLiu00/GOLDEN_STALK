import React, { useEffect, useRef, useState } from 'react';
import { Check, Circle, Loader2, Rocket, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { resolveImageUrl } from '@/lib/local-images';
import type { AgentDraft } from '@/lib/agent-demo-store';
import {
  getPublisherAgentStatus,
  pingPublisherAgent,
  PUBLISHER_AGENT_HINT,
  startPublisherAgentJob,
} from '@/lib/publisher-agent';
import ConfettiBurst from './ConfettiBurst';
import { tr } from '@/lib/admin-i18n';
import {
  getPublishDemoStatus,
  startPublishDemo,
  type PublishDemoPhase,
  type PublishDemoStatus,
} from '@/api/admin/publish-demo';

interface PublishDemoDialogProps {
  open: boolean;
  draft: AgentDraft | null;
  token: string;
  onOpenChange: (open: boolean) => void;
  onPublished: (draft: AgentDraft) => void;
}

const ORDER: PublishDemoPhase[] = [
  'launching',
  'opening',
  'waiting_login',
  'uploading',
  'filling',
  'ready',
  'publishing',
  'done',
];

const STEPS: Array<{ label: string; start: number; end: number }> = [
  { label: tr('打开 Chrome 并进入小红书发布页'), start: 0, end: 1 },
  { label: tr('检查登录状态（首次需在 Chrome 窗口扫码）'), start: 2, end: 2 },
  { label: tr('上传图文素材'), start: 3, end: 3 },
  { label: tr('填写标题与正文'), start: 4, end: 4 },
  { label: tr('自动提交发布'), start: 5, end: 6 },
  { label: tr('发布完成'), start: 7, end: 7 },
];

const PublishDemoDialog: React.FC<PublishDemoDialogProps> = ({
  open,
  draft,
  token,
  onOpenChange,
  onPublished,
}) => {
  const [status, setStatus] = useState<PublishDemoStatus | null>(null);
  const [startError, setStartError] = useState('');
  const [lastPhase, setLastPhase] = useState<PublishDemoPhase>('launching');
  const logRef = useRef<HTMLDivElement | null>(null);
  const notifiedRef = useRef(false);
  const onPublishedRef = useRef(onPublished);
  onPublishedRef.current = onPublished;

  const draftId = draft?.id ?? '';

  useEffect(() => {
    if (!open || !draftId || !token) {
      return;
    }
    let cancelled = false;
    notifiedRef.current = false;
    setStatus(null);
    setStartError('');
    setLastPhase('launching');

    if (!draft) {
      return;
    }

    // 部署在 Vercel 等线上环境时，通过用户电脑上的本机发布助手驱动 Chrome；本地开发环境直接用本地后端
    const useAgent =
      typeof window !== 'undefined' &&
      window.location.hostname !== 'localhost' &&
      window.location.hostname !== '127.0.0.1';

    const payload = useAgent
      ? {
          draftId: draft.id,
          title: draft.title,
          body: draft.body,
          tags: draft.tags,
          images: draft.images.map((image) =>
            new URL(resolveImageUrl(image), window.location.origin).href,
          ),
          platform: draft.platform,
          autoPublish: true,
        }
      : {
          draftId: draft.id,
          title: draft.title,
          body: draft.body,
          tags: draft.tags,
          images: draft.images,
          platform: draft.platform,
          autoPublish: true,
        };

    const start = async (): Promise<void> => {
      try {
        let initial: PublishDemoStatus;
        if (useAgent) {
          const alive = await pingPublisherAgent();
          if (!alive.ok) {
            throw new Error(
              PUBLISHER_AGENT_HINT + (alive.error ? tr('（诊断：') + alive.error + tr('）') : ''),
            );
          }
          initial = await startPublisherAgentJob(payload);
        } else {
          initial = await startPublishDemo(token, payload);
        }
        if (!cancelled) setStatus(initial);
      } catch (error: unknown) {
        if (!cancelled) {
          const message =
            error instanceof Error && error.message ? error.message : getApiErrorMessage(error);
          setStartError(message);
        }
      }
    };
    void start();

    const timer = setInterval(() => {
      const request = useAgent ? getPublisherAgentStatus() : getPublishDemoStatus(token);
      request
        .then((next) => {
          if (!cancelled) setStatus(next);
        })
        .catch(() => undefined);
    }, 1500);

    return () => {
      cancelled = true;
      clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, draftId, token]);

  useEffect(() => {
    if (status && status.phase !== 'error') {
      setLastPhase(status.phase);
    }
  }, [status]);

  useEffect(() => {
    if (status?.phase === 'done' && draft && !notifiedRef.current) {
      notifiedRef.current = true;
      onPublishedRef.current(draft);
    }
  }, [status?.phase, draft]);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = logRef.current.scrollHeight;
    }
  }, [status?.logs.length]);

  const phase = status?.phase ?? 'launching';
  const currentIndex = status && status.phase !== 'error' ? ORDER.indexOf(status.phase) : -1;
  const hasError = phase === 'error' || Boolean(startError);
  const stepIndex = ORDER.indexOf(lastPhase);

  return (
    <>
      {phase === 'done' ? <ConfettiBurst /> : null}
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[620px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Rocket className="size-4 text-wheat-deep" />
            {tr('发布到小红书')}
          </DialogTitle>
          <DialogDescription className="line-clamp-2">
            {draft ? `${tr(draft.platform)} · ${draft.title}` : tr('准备发布图文')}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          <div className="space-y-2.5 rounded-lg border border-card-border bg-muted/25 p-4">
            {STEPS.map((step, index) => {
              let state: 'done' | 'active' | 'pending' | 'error' = 'pending';
              if (!hasError) {
                if (phase === 'done' || (currentIndex >= 0 && currentIndex > step.end)) {
                  state = 'done';
                } else if (currentIndex >= step.start && currentIndex <= step.end) {
                  state = 'active';
                }
              } else if (stepIndex >= step.start && stepIndex <= step.end) {
                state = 'error';
              } else if (stepIndex > step.end) {
                state = 'done';
              }
              return (
                <div key={step.label} className="flex items-start gap-2.5">
                  <span
                    className={cn(
                      'mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border text-[10px]',
                      state === 'done' && 'border-emerald-300 bg-emerald-50 text-emerald-600',
                      state === 'active' && 'border-amber-300 bg-amber-50 text-amber-600',
                      state === 'pending' && 'border-card-border bg-card text-muted-foreground',
                      state === 'error' && 'border-rose-300 bg-rose-50 text-rose-600',
                    )}
                  >
                    {state === 'done' ? (
                      <Check className="size-3" />
                    ) : state === 'active' ? (
                      <Loader2 className="size-3 animate-spin" />
                    ) : state === 'error' ? (
                      <XCircle className="size-3" />
                    ) : (
                      <Circle className="size-2.5" />
                    )}
                  </span>
                  <div className="min-w-0">
                    <p
                      className={cn(
                        'text-[13px] leading-5',
                        state === 'pending' ? 'text-muted-foreground' : 'text-foreground',
                        state === 'done' && 'text-emerald-700',
                      )}
                    >
                      {step.label}
                    </p>
                    {index === 1 && state === 'active' ? (
                      <p className="mt-0.5 text-[11px] leading-relaxed text-amber-700">
                        {tr('请在弹出的 Chrome 窗口中完成扫码或短信登录，登录后流程会自动继续')}
                      </p>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>

          {status?.message ? (
            <div
              className={cn(
                'rounded-lg border px-3 py-2.5 text-[12px] leading-relaxed',
                hasError
                  ? 'border-rose-200 bg-rose-50/70 text-rose-700'
                  : phase === 'done'
                    ? 'border-emerald-200 bg-emerald-50/70 text-emerald-700'
                    : phase === 'ready'
                      ? 'border-wheat-deep/40 bg-wheat/15 text-wheat-deep'
                      : 'border-card-border bg-card text-foreground/80',
              )}
            >
              {hasError ? startError || status?.error || status?.message : status.message}
            </div>
          ) : null}

          {hasError && !status?.message && startError ? (
            <div className="rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2.5 text-[12px] leading-relaxed text-rose-700">
              {startError}
            </div>
          ) : null}

          <div
            ref={logRef}
            className="max-h-[140px] space-y-1.5 overflow-y-auto rounded-lg border border-card-border bg-card p-3"
          >
            {status?.logs.length ? (
              status.logs.map((log, index) => (
                <div key={`${log.time}-${index}`} className="flex gap-2.5 text-[11px] leading-relaxed">
                  <span className="tnum shrink-0 text-muted-foreground">{log.time}</span>
                  <span className="text-foreground/80">{log.text}</span>
                </div>
              ))
            ) : (
              <p className="text-[11px] text-muted-foreground">{tr('正在准备发布流程…')}</p>
            )}
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <p className="text-[11px] leading-relaxed text-muted-foreground">
            {tr('审核通过后全自动执行：打开 Chrome → 上传图文 → 填写内容 → 提交发布')}
          </p>
          <div className="flex items-center gap-2">
            {phase === 'done' || hasError ? (
              <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
                {tr('关闭')}
              </Button>
            ) : null}
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
    </>
  );
};

export default PublishDemoDialog;
