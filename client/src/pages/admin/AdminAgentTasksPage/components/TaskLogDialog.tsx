import React from 'react';
import { ScrollText } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { AgentTask } from '@/lib/agent-demo-store';
import { tr } from '@/lib/admin-i18n';

interface TaskLogDialogProps {
  task: AgentTask | null;
  onOpenChange: (open: boolean) => void;
}

const TaskLogDialog: React.FC<TaskLogDialogProps> = ({ task, onOpenChange }) => (
  <Dialog open={Boolean(task)} onOpenChange={onOpenChange}>
    <DialogContent className="sm:max-w-[560px]">
      <DialogHeader>
        <DialogTitle className="flex items-center gap-2">
          <ScrollText className="size-4 text-wheat-deep" />
          {tr('执行日志')}
        </DialogTitle>
        <DialogDescription>{task?.name}</DialogDescription>
      </DialogHeader>

      <div className="max-h-[360px] space-y-2.5 overflow-y-auto rounded-lg border border-card-border bg-muted/25 p-4">
        {task?.logs.length ? (
          task.logs.map((log, index) => (
            <div key={`${log.time}-${index}`} className="flex gap-3 text-[12px] leading-relaxed">
              <span className="tnum shrink-0 text-muted-foreground">{log.time}</span>
              <span className="text-foreground">{log.text}</span>
            </div>
          ))
        ) : (
          <p className="text-[12px] text-muted-foreground">{tr('暂无日志')}</p>
        )}
      </div>
    </DialogContent>
  </Dialog>
);

export default TaskLogDialog;
