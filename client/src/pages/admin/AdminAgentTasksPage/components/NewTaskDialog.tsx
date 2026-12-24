import React, { useEffect, useState } from 'react';
import { ImageIcon, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { resolveImageUrl } from '@/lib/local-images';
import { cn } from '@/lib/utils';
import { tr } from '@/lib/admin-i18n';
import {
  createTask,
  DEFAULT_PRESET_POST_ID,
  getPresetPost,
  PRESET_POSTS,
} from '@/lib/agent-demo-store';

interface NewTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PLATFORMS = ['小红书', '抖音图文', '公众号'];
const XHS_STYLES = ['默认', '种草分享', '干货攻略', '故事叙述', '测评对比'];

const NewTaskDialog: React.FC<NewTaskDialogProps> = ({ open, onOpenChange }) => {
  const [presetId, setPresetId] = useState(DEFAULT_PRESET_POST_ID);
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [style, setStyle] = useState(XHS_STYLES[0]);
  const [audience, setAudience] = useState('');
  const [brief, setBrief] = useState('');

  const preset = getPresetPost(presetId);

  const applyPreset = (nextPresetId: string): void => {
    const nextPreset = getPresetPost(nextPresetId);
    setPresetId(nextPresetId);
    if (!nextPreset) return;
    setName(nextPreset.name);
    setPlatform(nextPreset.platform);
    setStyle(XHS_STYLES[0]);
    setAudience(nextPreset.audience);
    setBrief(nextPreset.brief);
  };

  useEffect(() => {
    if (open) {
      applyPreset(DEFAULT_PRESET_POST_ID);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error(tr('请填写任务名称'));
      return;
    }
    if (!brief.trim()) {
      toast.error(tr('请填写内容需求'));
      return;
    }
    createTask({
      name,
      platform,
      style: platform === '小红书' ? style : undefined,
      audience: audience.trim() || tr('未指定'),
      brief,
      presetId,
    });
    toast.success(tr('任务已创建，点击「启动任务」交给智能体团队执行'));
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-wheat-deep" />
            {tr('新建获客任务')}
          </DialogTitle>
          <DialogDescription>
            {tr('填写目标平台与内容需求，创建后由你决定何时启动智能体团队执行。')}
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">{tr('参考预制图文')}</span>
            <div className="flex flex-wrap gap-2">
              {PRESET_POSTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => applyPreset(item.id)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-[12px] transition-colors',
                    presetId === item.id
                      ? 'border-wheat-deep bg-wheat/20 font-medium text-wheat-deep'
                      : 'border-card-border bg-card text-muted-foreground hover:bg-muted/50',
                  )}
                >
                  {tr(item.label)}
                </button>
              ))}
            </div>
            {preset ? (
              <div className="rounded-md border border-card-border bg-muted/30 p-2.5">
                <div className="flex gap-1.5">
                  {preset.images.map((image) => (
                    <span
                      key={image}
                      className="block size-14 shrink-0 overflow-hidden rounded-sm border border-card-border bg-card"
                    >
                      <img
                        src={resolveImageUrl(image)}
                        alt={preset.title}
                        className="size-full object-cover"
                      />
                    </span>
                  ))}
                </div>
                <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
                  <ImageIcon className="mt-0.5 size-3 shrink-0" />
                  <span>
                    {tr('默认沿用预制图文「')}
                    {preset.title}
                    {tr('」的文案与这组 4 张图片，生成草稿时保持一致。')}
                  </span>
                </p>
              </div>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="agent-task-name" className="text-[13px] font-medium text-foreground">
              {tr('任务名称')}
            </label>
            <Input
              id="agent-task-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={tr('例如：秋季家居挂画种草 · 小红书')}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">{tr('发布平台')}</span>
            <div className="flex flex-wrap gap-2">
              {PLATFORMS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setPlatform(item)}
                  className={cn(
                    'rounded-md border px-3 py-1.5 text-[12px] transition-colors',
                    platform === item
                      ? 'border-wheat-deep bg-wheat/20 font-medium text-wheat-deep'
                      : 'border-card-border bg-card text-muted-foreground hover:bg-muted/50',
                  )}
                >
                  {tr(item)}
                </button>
              ))}
            </div>
          </div>

          {platform === '小红书' ? (
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-foreground">{tr('发布风格')}</span>
              <div className="flex flex-wrap gap-2">
                {XHS_STYLES.map((item) => (
                  <button
                    key={item}
                    type="button"
                    onClick={() => setStyle(item)}
                    className={cn(
                      'rounded-md border px-3 py-1.5 text-[12px] transition-colors',
                      style === item
                        ? 'border-wheat-deep bg-wheat/20 font-medium text-wheat-deep'
                        : 'border-card-border bg-card text-muted-foreground hover:bg-muted/50',
                    )}
                  >
                    {tr(item)}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                {tr('选择「默认」时沿用品牌常规语气，也可指定小红书笔记风格。')}
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="agent-task-audience" className="text-[13px] font-medium text-foreground">
              {tr('目标人群')}
            </label>
            <Input
              id="agent-task-audience"
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              placeholder={tr('例如：25-40 岁新中式家居爱好者')}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="agent-task-brief" className="text-[13px] font-medium text-foreground">
              {tr('内容需求')}
            </label>
            <Textarea
              id="agent-task-brief"
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              rows={3}
              placeholder={tr('描述要采集的方向、内容角度或希望突出的卖点')}
            />
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                {tr('取消')}
              </Button>
            </DialogClose>
            <Button type="submit">{tr('创建任务')}</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default NewTaskDialog;
