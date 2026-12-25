import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface AdminErrorStateProps {
  message: string;
  title?: string;
  onRetry?: () => void;
  retrying?: boolean;
}

const AdminErrorState: React.FC<AdminErrorStateProps> = ({
  message,
  title = '加载失败',
  onRetry,
  retrying = false,
}) => {
  return (
    <Alert variant="destructive">
      <AlertTriangle className="size-4" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="gap-3">
        <p>{message}</p>
        {onRetry ? (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={retrying}
            onClick={onRetry}
          >
            <RefreshCw className={retrying ? 'size-3.5 animate-spin' : 'size-3.5'} />
            {retrying ? '重试中…' : '重试'}
          </Button>
        ) : null}
      </AlertDescription>
    </Alert>
  );
};

export default AdminErrorState;
