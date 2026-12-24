import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  CheckCircle2,
  Clock3,
  Inbox,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { resolveImageUrl } from '@/lib/local-images';
import { getAdminToken } from '@/lib/admin-auth';
import { cn } from '@/lib/utils';
import {
  approveDraft,
  getDraftStatusMeta,
  publishDraft,
  rejectDraft,
  resubmitDraft,
  useAgentDemo,
  type AgentDraft,
  type DraftStatus,
} from '@/lib/agent-demo-store';
import AdminPageHeader from '../components/AdminPageHeader';
import DraftPreview from './components/DraftPreview';
import PublishDemoDialog from './components/PublishDemoDialog';
import { tr } from '@/lib/admin-i18n';

type ReviewFilter = DraftStatus | 'all';

const FILTERS: Array<{ value: ReviewFilter; label: string }> = [
  { value: 'pending', label: tr('待审核') },
  { value: 'approved', label: tr('已通过') },
  { value: 'rejected', label: tr('已驳回') },
  { value: 'published', label: tr('已发布') },
  { value: 'all', label: tr('全部') },
];

const QUICK_REASONS = [
  tr('封面图不够清晰'),
  tr('标题吸引力不足'),
  tr('内容与品牌调性不符'),
  tr('疑似夸大宣传'),
  tr('缺少产品/购买引导'),
];

const AdminReviewPage: React.FC = () => {
  const { drafts } = useAgentDemo();
  const [searchParams] = useSearchParams();
  const draftParam = searchParams.get('draft');

  const [filter, setFilter] = useState<ReviewFilter>('pending');
  const [selectedId, setSelectedId] = useState<string | null>(draftParam);
  const [quickReason, setQuickReason] = useState('');
  const [note, setNote] = useState('');
  const [publishTarget, setPublishTarget] = useState<AgentDraft | null>(null);
  const token = getAdminToken() ?? '';

  const counts = useMemo(() => {
    const base: Record<ReviewFilter, number> = {
      all: drafts.length,
      pending: 0,
      approved: 0,
      rejected: 0,
      published: 0,
    };
    drafts.forEach((draft) => {
      base[draft.status] += 1;
    });
    return base;
  }, [drafts]);

  const filteredDrafts = useMemo(() => {
    const list = filter === 'all' ? drafts : drafts.filter((draft) => draft.status === filter);
    return [...list].sort((a, b) => {
      if (a.status === 'pending' && b.status !== 'pending') return -1;
      if (b.status === 'pending' && a.status !== 'pending') return 1;
      return 0;
    });
  }, [drafts, filter]);

  const activeDraft: AgentDraft | null = useMemo(() => {
    if (!filteredDrafts.length) {
      return null;
    }
    return filteredDrafts.find((draft) => draft.id === selectedId) ?? filteredDrafts[0];
  }, [filteredDrafts, selectedId]);

  const handleSelect = (draft: AgentDraft): void => {
    setSelectedId(draft.id);
    setQuickReason('');
    setNote('');
  };

  const handleApprove = (): void => {
    if (!activeDraft) return;
    const approvedDraft = activeDraft;
    approveDraft(approvedDraft.id);
    setQuickReason('');
    setNote('');
    setSelectedId(null);
    if (approvedDraft.platform === '小红书') {
      setPublishTarget(approvedDraft);
    }
  };

  const handleReject = (): void => {
    if (!activeDraft) return;
    const reason = [quickReason, note.trim()].filter(Boolean).join('；');
    if (!reason) {
      toast.error(tr('请先选择或填写驳回原因'));
      return;
    }
    rejectDraft(activeDraft.id, reason);
    setQuickReason('');
    setNote('');
    setSelectedId(null);
  };

  const handleResubmit = (): void => {
    if (!activeDraft) return;
    resubmitDraft(activeDraft.id);
    setSelectedId(activeDraft.id);
    setFilter('pending');
  };

  const handlePublish = (): void => {
    if (!activeDraft) return;
    if (activeDraft.platform === '小红书') {
      setPublishTarget(activeDraft);
      return;
    }
    publishDraft(activeDraft.id);
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title={tr("内容审核")}
        description={tr("智能体团队生成的图文在这里人工把关：通过后自动进入发布，驳回退回创作")}
      />

      <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
        <div className="space-y-3">
          <div className="flex flex-wrap gap-1.5">
            {FILTERS.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setFilter(item.value);
                  setSelectedId(null);
                }}
                className={cn(
                  'inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-[12px] transition-colors',
                  filter === item.value
                    ? 'border-wheat-deep/50 bg-wheat/20 font-medium text-wheat-deep'
                    : 'border-card-border bg-card text-muted-foreground hover:bg-muted/40',
                )}
              >
                {item.label}
                <span className="tnum text-[11px] opacity-70">{counts[item.value]}</span>
              </button>
            ))}
          </div>

          <div className="max-h-[640px] space-y-2 overflow-y-auto pr-0.5">
            {filteredDrafts.length === 0 ? (
              <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-card-border bg-card/60 py-12 text-center">
                <Inbox className="size-5 text-muted-foreground" />
                <p className="text-[12px] text-muted-foreground">{tr('这里还没有内容')}</p>
              </div>
            ) : (
              filteredDrafts.map((draft) => {
                const meta = getDraftStatusMeta(draft.status);
                const isActive = activeDraft?.id === draft.id;
                return (
                  <button
                    key={draft.id}
                    type="button"
                    onClick={() => handleSelect(draft)}
                    className={cn(
                      'flex w-full items-start gap-3 rounded-xl border bg-card p-2.5 text-left transition-colors',
                      isActive
                        ? 'border-wheat-deep/60 ring-1 ring-wheat-deep/25'
                        : 'border-card-border hover:bg-muted/30',
                    )}
                  >
                    <div className="size-16 shrink-0 overflow-hidden rounded-lg bg-muted/40">
                      {draft.images[0] ? (
                        <img
                          src={resolveImageUrl(draft.images[0])}
                          alt=""
                          className="size-full object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 text-[13px] font-medium leading-snug text-foreground">
                        {draft.title}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded-sm border border-card-border bg-muted/40 px-1.5 text-[10px] leading-4 text-muted-foreground">
                          {tr(draft.platform)}
                        </span>
                        <span
                          className={cn(
                            'rounded-sm border px-1.5 text-[10px] leading-4',
                            meta.className,
                          )}
                        >
                          {draft.status === 'pending' ? tr('待审核') : meta.label}
                        </span>
                      </div>
                      <p className="tnum mt-1 text-[10px] text-muted-foreground">{draft.createdAt}</p>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {activeDraft ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(0,400px)_minmax(0,1fr)]">
            <DraftPreview draft={activeDraft} />

            <div className="space-y-4">
              <div className="rounded-xl border border-card-border bg-card p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-[15px] font-medium text-foreground">{tr('人工审核')}</h3>
                    <p className="mt-0.5 text-[12px] text-muted-foreground">
                      {tr('草稿 ID：')}{activeDraft.id}
                    </p>
                  </div>
                  <span
                    className={cn(
                      'rounded-md border px-2 py-0.5 text-[11px] font-medium leading-5',
                      getDraftStatusMeta(activeDraft.status).className,
                    )}
                  >
                    {getDraftStatusMeta(activeDraft.status).label}
                  </span>
                </div>

                {activeDraft.status === 'pending' ? (
                  <div className="mt-4 space-y-4">
                    <div>
                      <p className="text-[12px] font-medium text-foreground">
                        {tr('驳回原因')} <span className="font-normal text-muted-foreground">{tr('（驳回时必填）')}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {QUICK_REASONS.map((reason) => (
                          <button
                            key={reason}
                            type="button"
                            onClick={() =>
                              setQuickReason((current) => (current === reason ? '' : reason))
                            }
                            className={cn(
                              'rounded-full border px-2.5 py-1 text-[11px] transition-colors',
                              quickReason === reason
                                ? 'border-rose-300 bg-rose-50 text-rose-600'
                                : 'border-card-border bg-card text-muted-foreground hover:bg-muted/40',
                            )}
                          >
                            {reason}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="review-note"
                        className="text-[12px] font-medium text-foreground"
                      >
                        {tr('补充意见')}
                      </label>
                      <Textarea
                        id="review-note"
                        value={note}
                        onChange={(event) => setNote(event.target.value)}
                        rows={3}
                        className="mt-1.5"
                        placeholder={tr("写给创作智能体的修改建议，例如：标题再突出「非遗手作」，第二张图换成场景图")}
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-card-border pt-4">
                      <Button type="button" onClick={handleApprove}>
                        <CheckCircle2 className="size-4" />
                        {tr('通过审核')}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className="border-rose-200 text-rose-600 hover:bg-rose-50"
                        onClick={handleReject}
                      >
                        <XCircle className="size-4" />
                        {tr('驳回并退回创作')}
                      </Button>
                      <span className="ml-auto text-[11px] text-muted-foreground">
                        {tr('审核人：运营管理员')}
                      </span>
                    </div>
                  </div>
                ) : null}

                {activeDraft.status === 'approved' ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50/60 px-3 py-2.5 text-[12px] leading-relaxed text-emerald-800">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
                      <div>
                        <p className="font-medium">{tr('已通过审核，等待发布')}</p>
                        <p className="mt-0.5 text-emerald-700/80">
                          {activeDraft.reviewer ?? tr('运营管理员')} · {activeDraft.reviewedAt ?? tr('刚刚')}
                        </p>
                      </div>
                    </div>
                    <Button type="button" onClick={handlePublish}>
                      <Send className="size-4" />
                      {tr('发布到')}{tr(activeDraft.platform)}
                    </Button>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">
                      {tr('点击后会打开真实 Chrome，进入小红书发布页并自动上传图片、填写图文并提交发布。')}
                    </p>
                  </div>
                ) : null}

                {activeDraft.status === 'rejected' ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50/60 px-3 py-2.5 text-[12px] leading-relaxed text-rose-800">
                      <XCircle className="mt-0.5 size-4 shrink-0" />
                      <div>
                        <p className="font-medium">{tr('已驳回，退回创作环节修改')}</p>
                        <p className="mt-1">{tr('驳回原因：')}{activeDraft.rejectReason ?? tr('未填写')}</p>
                        <p className="mt-0.5 text-rose-700/80">
                          {activeDraft.reviewer ?? tr('运营管理员')} · {activeDraft.reviewedAt ?? tr('刚刚')}
                        </p>
                      </div>
                    </div>
                    <Button type="button" variant="outline" onClick={handleResubmit}>
                      <RotateCcw className="size-4" />
                      {tr('修改完成，重新送审')}
                    </Button>
                  </div>
                ) : null}

                {activeDraft.status === 'published' ? (
                  <div className="mt-4 flex items-start gap-2 rounded-lg border border-sky-200 bg-sky-50/60 px-3 py-2.5 text-[12px] leading-relaxed text-sky-800">
                    <Clock3 className="mt-0.5 size-4 shrink-0" />
                    <div>
                      <p className="font-medium">{tr('已发布至')}{tr(activeDraft.platform)}</p>
                      <p className="mt-0.5 text-sky-700/80">
                        {activeDraft.reviewer ?? tr('运营管理员')} · {activeDraft.reviewedAt ?? tr('刚刚')}
                      </p>
                    </div>
                  </div>
                ) : null}
              </div>

            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-card-border bg-card/60 py-20 text-center">
            <Inbox className="size-7 text-muted-foreground" />
            <p className="text-[13px] text-muted-foreground">{tr('当前分类下没有待处理的内容')}</p>
          </div>
        )}
      </div>

      <PublishDemoDialog
        open={Boolean(publishTarget)}
        draft={publishTarget}
        token={token}
        onOpenChange={(open) => {
          if (!open) setPublishTarget(null);
        }}
        onPublished={(draft) => {
          publishDraft(draft.id);
        }}
      />
    </div>
  );
};

export default AdminReviewPage;
