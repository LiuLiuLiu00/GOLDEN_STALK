import React, { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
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
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useUpdateProduct } from '@/hooks/use-admin';
import { getApiErrorMessage } from '@/lib/api-error';
import type { Product, UpdateProductRequest } from '@shared/api.interface';
import { tr } from '@/lib/admin-i18n';

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/;
const STOCK_PATTERN = /^\d+$/;

const productSchema = z.object({
  price: z
    .string()
    .refine((value) => PRICE_PATTERN.test(value.trim()), tr('请输入有效价格，最多两位小数'))
    .refine((value) => {
      const amount = Number(value.trim());
      return Number.isFinite(amount) && amount >= 10 && amount <= 100000;
    }, tr('价格需在 10–100000 美元之间')),
  stock: z
    .string()
    .refine((value) => STOCK_PATTERN.test(value.trim()), tr('请输入整数库存'))
    .refine((value) => {
      const amount = Number(value.trim());
      return amount >= 0 && amount <= 999;
    }, tr('库存需在 0–999 之间')),
  isActive: z.boolean(),
  featured: z.boolean(),
});

type ProductFormValues = z.input<typeof productSchema>;

const buildDefaults = (product: Product): ProductFormValues => ({
  price: (product.priceCents / 100).toFixed(2),
  stock: String(product.stock),
  isActive: product.isActive,
  featured: product.featured,
});

interface ProductEditDialogProps {
  token: string;
  product: Product;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ProductEditDialog: React.FC<ProductEditDialogProps> = ({
  token,
  product,
  open,
  onOpenChange,
}) => {
  const updateProduct = useUpdateProduct(token);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ProductFormValues>({
    resolver: zodResolver(productSchema),
    defaultValues: buildDefaults(product),
  });

  useEffect(() => {
    if (!open) return;
    form.reset(buildDefaults(product));
    setSubmitError(null);
  }, [open, product, form]);

  const onSubmit: SubmitHandler<ProductFormValues> = async (data) => {
    if (updateProduct.isPending) return;
    setSubmitError(null);
    const priceCents = Math.round(Number(data.price.trim()) * 100);
    const stock = Number(data.stock.trim());
    const body: UpdateProductRequest = {
      priceCents,
      stock,
      isActive: data.isActive,
      featured: data.featured,
    };
    try {
      await updateProduct.mutateAsync({ id: product.id, body });
      toast.success(tr('商品已更新'));
      onOpenChange(false);
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, tr('更新失败')));
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{tr('编辑作品')}</DialogTitle>
          <DialogDescription>{product.name}</DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            {submitError ? (
              <Alert variant="destructive">
                <AlertTriangle className="size-4" />
                <AlertDescription>{submitError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-wrap gap-4">
              <FormField
                control={form.control}
                name="price"
                render={({ field }) => (
                  <FormItem className="min-w-0 flex-1">
                    <FormLabel>
                      {tr('价格（美元）')} <span aria-hidden="true" className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="decimal"
                        autoComplete="off"
                        placeholder="680.00"
                        className="tnum"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="stock"
                render={({ field }) => (
                  <FormItem className="min-w-0 flex-1">
                    <FormLabel>
                      {tr('库存')} <span aria-hidden="true" className="text-destructive">*</span>
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="text"
                        inputMode="numeric"
                        autoComplete="off"
                        placeholder="0"
                        className="tnum"
                        {...field}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="isActive"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between gap-3 space-y-0 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <FormLabel>{tr('上架销售')}</FormLabel>
                    <FormDescription className="text-xs">
                      {tr('关闭后该作品不在前台展示。')}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="featured"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between gap-3 space-y-0 rounded-lg border border-border bg-muted/40 px-3 py-2.5">
                  <div className="min-w-0 space-y-0.5">
                    <FormLabel>{tr('首页精选')}</FormLabel>
                    <FormDescription className="text-xs">
                      {tr('开启后优先展示在精选系列。')}
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch checked={field.value} onCheckedChange={field.onChange} />
                  </FormControl>
                </FormItem>
              )}
            />

            <DialogFooter className="gap-2">
              <DialogClose asChild>
                <Button type="button" variant="outline" disabled={updateProduct.isPending}>
                  {tr('取消')}
                </Button>
              </DialogClose>
              <Button type="submit" disabled={updateProduct.isPending}>
                {updateProduct.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : null}
                {updateProduct.isPending ? tr('保存中…') : tr('保存更改')}
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
};

export default ProductEditDialog;
