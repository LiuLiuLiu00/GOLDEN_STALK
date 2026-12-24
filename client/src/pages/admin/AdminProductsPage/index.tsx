import React, { useState } from 'react';
import { Table, type TableColumnsType } from '@lark-apaas/client-toolkit/antd-table';
import { PackageOpen } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Image } from '@/components/ui/image';
import { Skeleton } from '@/components/ui/skeleton';
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import ProductEditDialog from '@/components/admin/ProductEditDialog';
import { useAdminProducts } from '@/hooks/use-admin';
import { getAdminToken } from '@/lib/admin-auth';
import { getApiErrorMessage } from '@/lib/api-error';
import { resolveImageUrl } from '@/lib/local-images';
import { cn } from '@/lib/utils';
import {
  formatUsdExact,
  type Product,
  type ProductCategory,
} from '@shared/api.interface';
import AdminErrorState from '../components/AdminErrorState';
import AdminPageHeader from '../components/AdminPageHeader';
import { tr } from '@/lib/admin-i18n';

const CATEGORY_LABELS_ZH: Record<ProductCategory, string> = {
  birds: tr('鸟类'),
  flora: tr('花卉'),
  animals: tr('动物'),
  landscape: tr('山水'),
  abstract: tr('抽象'),
};

const ProductsLoadingSkeleton: React.FC = () => (
  <div className="space-y-5" aria-hidden="true">
    <div className="space-y-2">
      <Skeleton className="h-7 w-32" />
      <Skeleton className="h-4 w-40" />
    </div>
    <div className="rounded-xl border border-card-border bg-card p-5">
      <div className="space-y-2.5">
        {Array.from({ length: 8 }).map((_, index) => (
          <div key={index} className="flex items-center gap-3">
            <Skeleton className="h-[70px] w-14 rounded-md" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-1/3" />
              <Skeleton className="h-3 w-1/4" />
            </div>
            <Skeleton className="h-8 w-16" />
          </div>
        ))}
      </div>
    </div>
  </div>
);

const AdminProductsPage: React.FC = () => {
  const token = getAdminToken() ?? '';
  const query = useAdminProducts(token);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);

  if (query.isPending) {
    return <ProductsLoadingSkeleton />;
  }

  if (query.isError || !query.data) {
    return (
      <div className="space-y-5">
        <AdminPageHeader title={tr("商品管理")} description={tr("管理作品的价格、库存与上下架状态")} />
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载作品失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      </div>
    );
  }

  const products = query.data;

  const columns: TableColumnsType<Product> = [
    {
      title: tr('作品'),
      dataIndex: 'name',
      key: 'name',
      fixed: 'left',
      width: 320,
      render: (_, record) => (
        <div className="flex items-center gap-3">
          <Image
            src={resolveImageUrl(record.imageUrl)}
            alt={`${record.name} ${tr('作品缩略图')}`}
            width={56}
            height={70}
            className="h-[70px] w-14 shrink-0 rounded-md object-cover"
          />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-medium text-foreground">{record.name}</p>
            <p className="tnum truncate text-[11px] text-muted-foreground">{record.slug}</p>
          </div>
        </div>
      ),
    },
    {
      title: tr('分类'),
      dataIndex: 'category',
      key: 'category',
      width: 110,
      render: (_, record) => (
        <span className="text-[13px] text-foreground/85">
          {CATEGORY_LABELS_ZH[record.category]}
        </span>
      ),
    },
    {
      title: tr('价格'),
      dataIndex: 'priceCents',
      key: 'priceCents',
      width: 130,
      align: 'right',
      render: (_, record) => (
        <span className="tnum text-[13px] font-medium text-foreground">
          {formatUsdExact(record.priceCents)}
        </span>
      ),
    },
    {
      title: tr('库存'),
      dataIndex: 'stock',
      key: 'stock',
      width: 100,
      align: 'right',
      render: (_, record) => (
        <span
          className={cn(
            'tnum text-[13px] font-medium',
            record.stock <= 2 ? 'text-warning' : 'text-foreground',
          )}
        >
          {record.stock}
        </span>
      ),
    },
    {
      title: tr('上架'),
      dataIndex: 'isActive',
      key: 'isActive',
      width: 100,
      render: (_, record) => (
        <Badge
          variant="secondary"
          className={cn(
            'border px-2.5 py-1 text-[11px] font-medium',
            record.isActive
              ? 'border-success/25 bg-success/12 text-success'
              : 'border-border bg-muted text-muted-foreground',
          )}
        >
          {record.isActive ? tr('已上架') : tr('已下架')}
        </Badge>
      ),
    },
    {
      title: tr('精选'),
      dataIndex: 'featured',
      key: 'featured',
      width: 90,
      render: (_, record) => (
        <span className="text-[13px] text-foreground/85">{record.featured ? tr('是') : tr('否')}</span>
      ),
    },
    {
      title: tr('操作'),
      key: 'action',
      fixed: 'right',
      width: 100,
      render: (_, record) => (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setEditingProduct(record)}
        >
          {tr('编辑')}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <AdminPageHeader title={tr("商品管理")} description={`${tr('共')} ${products.length} ${tr('件作品')}`} />

      {query.isError ? (
        <AdminErrorState
          message={getApiErrorMessage(query.error, tr('加载作品失败'))}
          onRetry={() => void query.refetch()}
          retrying={query.isFetching}
        />
      ) : null}

      <div className="rounded-xl border border-card-border bg-card p-5">
        {products.length === 0 ? (
          <Empty className="border-0">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <PackageOpen className="size-5" />
              </EmptyMedia>
              <EmptyTitle>{tr('暂无作品')}</EmptyTitle>
              <EmptyDescription>{tr('作品上架后会显示在这里。')}</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <Table<Product>
            columns={columns}
            dataSource={products}
            rowKey="id"
            loading={query.isFetching}
            pagination={false}
            scroll={{ x: 1100, y: 560 }}
          />
        )}
      </div>

      {editingProduct ? (
        <ProductEditDialog
          key={editingProduct.id}
          token={token}
          product={editingProduct}
          open
          onOpenChange={(nextOpen) => {
            if (!nextOpen) setEditingProduct(null);
          }}
        />
      ) : null}
    </div>
  );
};

export default AdminProductsPage;
