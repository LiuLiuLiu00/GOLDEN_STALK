import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { z } from 'zod';
import { AlertTriangle, Loader2, Truck } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useAdminOrderActions } from '@/hooks/use-admin';
import { getApiErrorMessage } from '@/lib/api-error';
import { CARRIERS, type Carrier, type ShipOrderRequest } from '@shared/api.interface';
import { tr } from '@/lib/admin-i18n';

const isCarrier = (value: string): value is Carrier =>
  CARRIERS.some((carrier) => carrier === value);

const shipSchema = z.object({
  carrier: z.string().refine(isCarrier, tr('请选择承运商')),
  trackingNumber: z
    .string()
    .trim()
    .min(4, tr('运单号至少 4 个字符'))
    .max(80, tr('运单号最多 80 个字符')),
});

type ShipFormInput = z.input<typeof shipSchema>;
type ShipFormOutput = z.output<typeof shipSchema>;

interface ShipOrderFormProps {
  token: string;
  orderNumber: string;
}

const ShipOrderForm: React.FC<ShipOrderFormProps> = ({ token, orderNumber }) => {
  const { shipOrder } = useAdminOrderActions(token);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const form = useForm<ShipFormInput, unknown, ShipFormOutput>({
    resolver: zodResolver(shipSchema),
    defaultValues: { carrier: '', trackingNumber: '' },
  });

  const onSubmit: SubmitHandler<ShipFormOutput> = async (data) => {
    if (shipOrder.isPending) return;
    if (!isCarrier(data.carrier)) {
      setSubmitError(tr('请选择承运商'));
      return;
    }
    setSubmitError(null);
    const request: ShipOrderRequest = {
      carrier: data.carrier,
      trackingNumber: data.trackingNumber,
    };
    try {
      await shipOrder.mutateAsync({ orderNumber, body: request });
      toast.success(tr('已发货并同步物流信息'));
      form.reset({ carrier: '', trackingNumber: '' });
    } catch (error) {
      setSubmitError(getApiErrorMessage(error, tr('发货失败，请稍后重试')));
    }
  };

  return (
    <Form {...form}>
      <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        {submitError ? (
          <Alert variant="destructive">
            <AlertTriangle className="size-4" />
            <AlertDescription>{submitError}</AlertDescription>
          </Alert>
        ) : null}

        <FormField
          control={form.control}
          name="carrier"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {tr('承运商')} <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger
                    ref={field.ref}
                    onBlur={field.onBlur}
                    className="w-full"
                  >
                    <SelectValue placeholder={tr("选择承运商")} />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {CARRIERS.map((carrier) => (
                    <SelectItem key={carrier} value={carrier}>
                      {carrier}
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
          name="trackingNumber"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                {tr('运单号')} <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  autoComplete="off"
                  placeholder={tr("请输入物流运单号")}
                  className="tnum"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={shipOrder.isPending}>
          {shipOrder.isPending ? (
            <Loader2 className="size-4 animate-spin" />
          ) : (
            <Truck className="size-4" />
          )}
          {shipOrder.isPending ? tr('发货中…') : tr('确认发货')}
        </Button>
      </form>
    </Form>
  );
};

export default ShipOrderForm;
