import React, { useCallback, useMemo, useState } from 'react';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import dayjs from 'dayjs';
import { Inbox, Search, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { useAdminMessages } from '@/hooks/use-admin';
import type { AdminMessageListParams } from '@/api/admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import {
  CONTACT_TOPIC_LABELS_ZH,
  MESSAGE_STATUSES,
  MESSAGE_STATUS_LABELS_ZH,
  type ContactMessage,
  type MessageStatus,
} from '@shared/api.interface';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';
import DemoTag from '../components/DemoTag';
import MessageDetailDialog from './components/MessageDetailDialog';
import MessageStatusBadge from './components/MessageStatusBadge';
import { UniversalLink } from '@lark-apaas/client-toolkit/components/UniversalLink';
import { tr } from '@/lib/admin-i18n';

type StatusFilter = MessageStatus | 'all';

interface StatusFilterItem {
  value: StatusFilter;
  label: string;
}

const STATUS_FILTERS: StatusFilterItem[] = [
  { value: 'all', label: tr('全部') },
  ...MESSAGE_STATUSES.map((status: MessageStatus): StatusFilterItem => ({
    value: status,
    label: MESSAGE_STATUS_LABELS_ZH[status],
  })),
];

const MessagesLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="space-y-2">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-56" />
    </div>
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: 5 }).map((_, index) => (
        <Skeleton key={index} className="h-8 w-24 rounded-md" />
      ))}
    </div>
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="mb-4 flex flex-wrap gap-2">
        <Skeleton className="h-9 w-full max-w-xs" />
        <Skeleton className="h-9 w-20" />
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: 8 }).map((_, index) => (
          <Skeleton key={index} className="h-11 w-full" />
        ))}
      </div>
    </div>
  </div>
);

const AdminMessagesPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const [status, setStatus] = useState<StatusFilter>('all');
  const [keyword, setKeyword] = useState('');
  const [submittedKeyword, setSubmittedKeyword] = useState('');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selected, setSelected] = useState<ContactMessage | null>(null);

  const params: AdminMessageListParams = {
    status: status === 'all' ? undefined : status,
    q: submittedKeyword.trim() === '' ? undefined : submittedKeyword.trim(),
    page,
    pageSize,
  };

  const query = useAdminMessages(token, params);
  const counts = query.data?.counts;

  const handleView = useCallback((message: ContactMessage) => {
    setSelected(message);
  }, []);

  const columns = useMemo<TableColumnsType<ContactMessage>>(
    () => [
      {
        title: tr('客户'),
        dataIndex: 'name',
        key: 'customer',
        fixed: 'left',
        width: 200,
        render: (_, record) => (
          <div className="min-w-0 space-y-0.5">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-[13px] font-medium text-foreground">
                {record.name}
              </span>
              {record.isDemo ? <DemoTag /> : null}
            </div>
            <UniversalLink
              to={`mailto:${record.email}`}
              title={record.email}
              className="tnum block truncate text-xs text-primary underline-offset-4 hover:underline"
            >
              {record.email}
            </UniversalLink>
          </div>
        ),
      },
      {
        title: tr('主题'),
        dataIndex: 'topic',
        key: 'topic',
        width: 110,
        render: (_, record) => (
          <span className="text-[12px] text-foreground/85">
            {CONTACT_TOPIC_LABELS_ZH[record.topic]}
          </span>
        ),
      },
      {
        title: tr('留言'),
        dataIndex: 'message',
        key: 'message',
        width: 320,
        render: (_, record) => (
          <p className="line-clamp-2 break-words text-[13px] leading-relaxed text-foreground/90">
            {record.message}
          </p>
        ),
      },
      {
        title: tr('状态'),
        dataIndex: 'status',
        key: 'status',
        width: 100,
        render: (_, record) => <MessageStatusBadge status={record.status} />,
      },
      {
        title: tr('提交时间'),
        dataIndex: 'createdAt',
        key: 'createdAt',
        width: 150,
        render: (_, record) => (
          <span className="tnum text-[12px] text-muted-foreground">
            {dayjs(record.createdAt).format('YYYY-MM-DD HH:mm')}
          </span>
        ),
      },
      {
        title: tr('操作'),
        key: 'action',
        fixed: 'right',
        width: 90,
        render: (_, record) => (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            className="text-primary"
            onClick={() => handleView(record)}
          >
            {tr('查看')}
          </Button>
        ),
      },
    ],
    [handleView],
  );

  const handleStatusChange = (nextStatus: StatusFilter) => {
    setStatus(nextStatus);
    setPage(1);
    setSelected(null);
  };

  const handleSearchSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmittedKeyword(keyword.trim());
    setPage(1);
    setSelected(null);
  };

  const handleClearSearch = () => {
    setKeyword('');
    setSubmittedKeyword('');
    setPage(1);
    setSelected(null);
  };

  const handlePageChange = (nextPage: number, nextPageSize: number) => {
    setSelected(null);
    if (nextPageSize !== pageSize) {
      setPageSize(nextPageSize);
      setPage(1);
      return;
    }
    setPage(nextPage);
  };

  const handleDetailOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setSelected(null);
  };

  const handleMessageUpdated = (updated: ContactMessage) => {
    setSelected(updated);
  };

  if (query.isPending) {
    return <MessagesLoadingSkeleton />;
  }

  const messages: ContactMessage[] = query.data?.items ?? [];
  const total: number = query.data?.total ?? 0;

  const header = (
    <AdminPageHeader
      title={tr("留言管理")}
      description={tr("查看客户咨询、邮箱与处理进度")}
      actions={
        query.data ? (
          <span className="tnum text-[12px] text-muted-foreground">{tr('共')} {total} {tr('条留言')}</span>
        ) : undefined
      }
    />
  );

  if (query.isError && !query.data) {
    return (
      <div className="space-y-5">
        {header}
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载留言失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {header}

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={tr("按留言状态筛选")}>
        {STATUS_FILTERS.map((item) => {
          const active = status === item.value;
          return (
            <Button
              key={item.value}
              type="button"
              size="sm"
              variant={active ? 'default' : 'outline'}
              aria-pressed={active}
              className="gap-1.5"
              onClick={() => handleStatusChange(item.value)}
            >
              <span>{item.label}</span>
              <span
                className={cn(
                  'tnum text-[11px]',
                  active ? 'text-primary-foreground/80' : 'text-muted-foreground',
                )}
              >
                {counts?.[item.value] ?? 0}
              </span>
            </Button>
          );
        })}
      </div>

      {query.isError ? (
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载留言失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : null}

      <div className="space-y-4 rounded-xl border border-card-border bg-card p-5">
        <form className="flex flex-wrap items-center gap-2" onSubmit={handleSearchSubmit}>
          <Input
            id="admin-message-search"
            aria-label={tr("搜索姓名、邮箱或留言内容")}
            placeholder={tr("搜索姓名、邮箱或留言内容")}
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
            className="min-w-0 flex-1 sm:max-w-xs"
          />
          <Button type="submit" size="sm" variant="secondary">
            <Search className="size-3.5" />
            {tr('搜索')}
          </Button>
          {submittedKeyword !== '' ? (
            <Button type="button" size="sm" variant="ghost" onClick={handleClearSearch}>
              <X className="size-3.5" />
              {tr('清除')}
            </Button>
          ) : null}
        </form>

        <Table<ContactMessage>
          columns={columns}
          dataSource={messages}
          rowKey="id"
          loading={query.isFetching}
          scroll={{ x: 980, y: 500 }}
          locale={{
            emptyText: (
              <Empty className="border-0 p-6 md:p-8">
                <EmptyHeader>
                  <EmptyMedia variant="icon">
                    <Inbox className="size-5" />
                  </EmptyMedia>
                  <EmptyTitle>{tr('暂无留言')}</EmptyTitle>
                  <EmptyDescription>{tr('暂无留言，或调整筛选条件。')}</EmptyDescription>
                </EmptyHeader>
              </Empty>
            ),
          }}
          pagination={
            total > 0
              ? {
                  current: page,
                  pageSize,
                  total,
                  showSizeChanger: true,
                  pageSizeOptions: [10, 20, 50],
                  showTotal: (count: number) => `${tr('共')} ${count} ${tr('条')}`,
                  onChange: handlePageChange,
                }
              : false
          }
        />
      </div>

      <MessageDetailDialog
        token={token}
        message={selected}
        open={selected !== null}
        onOpenChange={handleDetailOpenChange}
        onUpdated={handleMessageUpdated}
      />
    </div>
  );
};

export default AdminMessagesPage;
