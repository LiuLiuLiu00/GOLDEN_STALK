import React, { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import dayjs from 'dayjs';
import { AlertTriangle, Copy, Loader2, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button, buttonVariants } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { useDeleteMessage, useUpdateMessage } from '@/hooks/use-admin';
import { getApiErrorMessage } from '@/lib/api-error';
import {
  CONTACT_TOPIC_LABELS_ZH,
  MESSAGE_STATUSES,
  MESSAGE_STATUS_LABELS_ZH,
  isMessageStatus,
  type ContactMessage,
  type MessageStatus,
  type UpdateContactMessageRequest,
} from '@shared/api.interface';
import DemoTag from '../../components/DemoTag';
import MessageStatusBadge from './MessageStatusBadge';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { tr } from '@/lib/admin-i18n';

const ADMIN_NOTE_MAX_LENGTH = 1000;

const messageFormSchema = z.object({
  status: z.string().refine(isMessageStatus, tr('请选择处理状态')),
  adminNote: z
    .string()
    .trim()
    .max(
      ADMIN_NOTE_MAX_LENGTH,
      `${tr('内部备注最多')} ${ADMIN_NOTE_MAX_LENGTH} ${tr('个字符')}`,
    ),
});

type MessageFormInput = z.input<typeof messageFormSchema>;
type MessageFormOutput = z.output<typeof messageFormSchema>;

interface MessageDetailDialogProps {
  token: string;
  message: ContactMessage | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated: (message: ContactMessage) => void;
}

const MessageDetailDialog: React.FC<MessageDetailDialogProps> = ({
  token,
  message,
  open,
  onOpenChange,
  onUpdated,
}) => {
  const updateMessage = useUpdateMessage(token);
  const deleteMessage = useDeleteMessage(token);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const form = useForm<MessageFormInput, unknown, MessageFormOutput>({
    resolver: zodResolver(messageFormSchema),
    defaultValues: { status: 'new', adminNote: '' },
  });

  const adminNoteValue: string = form.watch('adminNote');

  useEffect(() => {
    if (!open || !message) {
      setSubmitError(null);
      setConfirmOpen(false);
      return;
    }
    form.reset({ status: message.status, adminNote: message.adminNote ?? '' });
    setSubmitError(null);
    setConfirmOpen(false);
  }, [open, message, form]);

  if (!message) return null;
  const currentMessage: ContactMessage = message;

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(currentMessage.email);
      toast.success(tr('邮箱已复制'));
    } catch {
      toast.error(tr('复制失败，请手动选择邮箱'));
    }
  };

  const onSubmit: SubmitHandler<MessageFormOutput> = async (data) => {
    if (updateMessage.isPending) return;
    if (!isMessageStatus(data.status)) {
      setSubmitError(tr('请选择处理状态'));
      return;
    }
    setSubmitError(null);
    const body: UpdateContactMessageRequest = {
      status: data.status,
      adminNote: data.adminNote,
    };
    try {
      const updated: ContactMessage = await updateMessage.mutateAsync({
        id: currentMessage.id,
        body,
      });
      onUpdated(updated);
      toast.success(tr('留言已更新'));
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, tr('更新留言失败')));
    }
  };

  const handleDelete = async () => {
    if (deleteMessage.isPending) return;
    try {
      await deleteMessage.mutateAsync(currentMessage.id);
      toast.success(tr('留言已删除'));
      setConfirmOpen(false);
      onOpenChange(false);
    } catch (error) {
      setConfirmOpen(false);
      toast.error(getApiErrorMessage(error, tr('删除留言失败')));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex flex-wrap items-center gap-2 pr-6">
            <span className="break-words">{currentMessage.name}</span>
            {currentMessage.isDemo ? <DemoTag /> : null}
          </DialogTitle>
          <DialogDescription>{tr('查看完整留言并更新处理进度。')}</DialogDescription>
        </DialogHeader>

        <div className="grid gap-x-4 gap-y-3 rounded-lg border border-card-border bg-card p-4 sm:grid-cols-2">
          <div className="min-w-0 space-y-1 sm:col-span-2">
            <p className="text-[11px] text-muted-foreground">{tr('客户邮箱')}</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <UniversalLink
                to={`mailto:${currentMessage.email}`}
                className="tnum min-w-0 break-all text-[13px] text-primary underline-offset-4 hover:underline"
              >
                {currentMessage.email}
              </UniversalLink>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="shrink-0"
                onClick={() => void handleCopyEmail()}
              >
                <Copy className="size-3.5" />
                {tr('复制邮箱')}
              </Button>
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] text-muted-foreground">{tr('主题')}</p>
            <p className="text-[13px] text-foreground">
              {CONTACT_TOPIC_LABELS_ZH[currentMessage.topic]}
            </p>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] text-muted-foreground">{tr('当前状态')}</p>
            <div>
              <MessageStatusBadge status={currentMessage.status} />
            </div>
          </div>
          <div className="min-w-0 space-y-1">
            <p className="text-[11px] text-muted-foreground">{tr('提交时间')}</p>
            <p className="tnum text-[13px] text-foreground">
              {dayjs(currentMessage.createdAt).format('YYYY-MM-DD HH:mm')}
            </p>
          </div>
          {currentMessage.pagePath ? (
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] text-muted-foreground">{tr('页面来源')}</p>
              <p className="tnum break-all text-[12px] text-muted-foreground">
                {currentMessage.pagePath}
              </p>
            </div>
          ) : null}
        </div>

        <section className="space-y-2">
          <h3 className="text-[13px] font-medium text-foreground">{tr('留言内容')}</h3>
          <div className="rounded-lg border border-border bg-muted/40 p-4">
            <p className="whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground">
              {currentMessage.message}
            </p>
          </div>
        </section>

        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <h3 className="text-[13px] font-medium text-foreground">{tr('处理结果')}</h3>

            {submitError ? (
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            ) : null}

            <FormField
              control={form.control}
              name="status"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    {tr('处理状态')} <span aria-hidden="true" className="text-destructive">*</span>
                  </FormLabel>
                  <Select value={field.value} onValueChange={field.onChange}>
                    <FormControl>
                      <SelectTrigger
                        ref={field.ref}
                        onBlur={field.onBlur}
                        className="w-full"
                      >
                        <SelectValue placeholder={tr("选择处理状态")} />
                      </SelectTrigger>
                    </FormControl>
                    <SelectContent>
                      {MESSAGE_STATUSES.map((value: MessageStatus) => (
                        <SelectItem key={value} value={value}>
                          {MESSAGE_STATUS_LABELS_ZH[value]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="adminNote"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-center justify-between gap-2">
                    <FormLabel>{tr('内部备注')}</FormLabel>
                    <span className="tnum text-[11px] text-muted-foreground">
                      {adminNoteValue.length}/{ADMIN_NOTE_MAX_LENGTH}
                    </span>
                  </div>
                  <FormControl>
                    <Textarea
                      maxLength={ADMIN_NOTE_MAX_LENGTH}
                      placeholder={tr("记录与客户的沟通要点")}
                      className="min-h-24"
                      {...field}
                    />
                  </FormControl>
                  <FormDescription className="text-xs">
                    {tr('仅后台可见，不会展示给客户。')}
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2 sm:justify-between">
              <Button
                type="button"
                variant="destructive"
                size="sm"
                disabled={deleteMessage.isPending}
                onClick={() => setConfirmOpen(true)}
              >
                <Trash2 className="size-3.5" />
                {tr('删除留言')}
              </Button>
              <div className="flex flex-col-reverse gap-2 sm:flex-row">
                <DialogClose asChild>
                  <Button type="button" variant="outline" disabled={updateMessage.isPending}>
                    {tr('取消')}
                  </Button>
                </DialogClose>
                <Button type="submit" disabled={updateMessage.isPending}>
                  {updateMessage.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : null}
                  {updateMessage.isPending ? tr('保存中…') : tr('保存处理结果')}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </Form>

        <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>{tr('确认删除这条留言？')}</AlertDialogTitle>
              <AlertDialogDescription>
                {tr('删除后留言与处理记录不可恢复，请确认已处理完毕。')}
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="gap-2">
              <AlertDialogCancel disabled={deleteMessage.isPending}>{tr('取消')}</AlertDialogCancel>
              <AlertDialogAction
                className={buttonVariants({ variant: 'destructive' })}
                disabled={deleteMessage.isPending}
                onClick={(event) => {
                  event.preventDefault();
                  void handleDelete();
                }}
              >
                {deleteMessage.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                {deleteMessage.isPending ? tr('删除中…') : tr('确认删除')}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </DialogContent>
    </Dialog>
  );
};

export default MessageDetailDialog;
