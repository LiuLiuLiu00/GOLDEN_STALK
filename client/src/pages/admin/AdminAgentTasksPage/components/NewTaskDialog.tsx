import React, { useState } from 'react';
import { Sparkles } from 'lucide-react';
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
import { cn } from '@/lib/utils';
import { createTask, getNextPresetPost } from '@/lib/agent-demo-store';

interface NewTaskDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const PLATFORMS = ['小红书', '抖音图文', '公众号'];
const XHS_STYLES = ['默认', '种草分享', '干货攻略', '故事叙述', '测评对比'];

const NewTaskDialog: React.FC<NewTaskDialogProps> = ({ open, onOpenChange }) => {
  const [name, setName] = useState('');
  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [style, setStyle] = useState(XHS_STYLES[0]);
  const [audience, setAudience] = useState('');
  const [brief, setBrief] = useState('');
  const nextPreset = getNextPresetPost();

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>): void => {
    event.preventDefault();
    if (!name.trim()) {
      toast.error('请填写任务名称');
      return;
    }
    if (!brief.trim()) {
      toast.error('请填写内容需求');
      return;
    }
    createTask({
      name,
      platform,
      style: platform === '小红书' ? style : undefined,
      audience: audience.trim() || '未指定',
      brief,
    });
    toast.success('任务已创建，点击「启动任务」交给智能体团队执行');
    setName('');
    setPlatform(PLATFORMS[0]);
    setStyle(XHS_STYLES[0]);
    setAudience('');
    setBrief('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[520px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-wheat-deep" />
            新建获客任务
          </DialogTitle>
          <DialogDescription>
            填写目标平台与内容需求，创建后由你决定何时启动智能体团队执行。
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4" onSubmit={handleSubmit}>
          <div className="space-y-1.5">
            <label htmlFor="agent-task-name" className="text-[13px] font-medium text-foreground">
              任务名称
            </label>
            <Input
              id="agent-task-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={`例如：${nextPreset.name}`}
            />
          </div>

          <div className="space-y-1.5">
            <span className="text-[13px] font-medium text-foreground">发布平台</span>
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
                  {item}
                </button>
              ))}
            </div>
          </div>

          {platform === '小红书' ? (
            <div className="space-y-1.5">
              <span className="text-[13px] font-medium text-foreground">发布风格</span>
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
                    {item}
                  </button>
                ))}
              </div>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                选择「默认」时沿用品牌常规语气，也可指定小红书笔记风格。
              </p>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="agent-task-audience" className="text-[13px] font-medium text-foreground">
              目标人群
            </label>
            <Input
              id="agent-task-audience"
              value={audience}
              onChange={(event) => setAudience(event.target.value)}
              placeholder={`例如：${nextPreset.audience}`}
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="agent-task-brief" className="text-[13px] font-medium text-foreground">
              内容需求
            </label>
            <Textarea
              id="agent-task-brief"
              value={brief}
              onChange={(event) => setBrief(event.target.value)}
              rows={3}
              placeholder={nextPreset.brief}
            />
          </div>

          <DialogFooter>
            <DialogClose asChild>
              <Button type="button" variant="outline">
                取消
              </Button>
            </DialogClose>
            <Button type="submit">创建任务</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default NewTaskDialog;
