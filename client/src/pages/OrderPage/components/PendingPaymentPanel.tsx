import React, { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { AlertCircle, FlaskConical, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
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
import { usePayOrder } from '@client/src/hooks/use-store';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { trackEvent } from '@client/src/lib/analytics';
import type { PayOrderRequest } from '@shared/api.interface';
import { paySchema, type PayFormValues } from './payment-schema';

interface PendingPaymentItem {
  productId: string | null;
  productSlug: string;
  productName: string;
  quantity: number;
  lineTotalCents: number;
}

interface PendingPaymentPanelProps {
  orderNumber: string;
  email: string;
  defaultCardholderName: string;
  totalCents: number;
  currency: string;
  items: PendingPaymentItem[];
  onPaid: () => void;
}

const PendingPaymentPanel: React.FC<PendingPaymentPanelProps> = ({
  orderNumber,
  email,
  defaultCardholderName,
  totalCents,
  currency,
  items,
  onPaid,
}) => {
  const payOrder = usePayOrder();
  const [submitting, setSubmitting] = useState(false);
  const [payError, setPayError] = useState('');

  const form = useForm<PayFormValues, unknown, PayFormValues>({
    resolver: zodResolver(paySchema),
    defaultValues: {
      cardholderName: defaultCardholderName,
      cardNumber: '',
      expiry: '',
      cvc: '',
    },
    mode: 'onTouched',
  });

  const onSubmit: SubmitHandler<PayFormValues> = async (data) => {
    if (submitting) return;
    setSubmitting(true);
    setPayError('');

    const body: PayOrderRequest = {
      email,
      cardNumber: data.cardNumber.replace(/\s+/g, ''),
      cardholderName: data.cardholderName.trim(),
      expiry: data.expiry.trim(),
      cvc: data.cvc.trim(),
    };

    try {
      await payOrder.mutateAsync({ orderNumber, body });
      const path = `/order/${orderNumber}`;
      void trackEvent('payment_completed', {
        pagePath: path,
        pageTitle: 'Order confirmation',
        orderNumber,
        valueCents: totalCents,
        currency,
        metadata: { itemCount: items.length },
      });
      items.forEach((item) => {
        void trackEvent('product_purchased', {
          pagePath: path,
          pageTitle: 'Order confirmation',
          productId: item.productId ?? undefined,
          productSlug: item.productSlug,
          productName: item.productName,
          valueCents: item.lineTotalCents,
          currency,
          orderNumber,
        });
      });
      toast.success('Payment received — your order is confirmed.');
      onPaid();
    } catch (error) {
      setPayError(
        getApiErrorMessage(
          error,
          'Payment could not be completed. Please check your card details and try again.',
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="mt-10 rounded-lg border border-primary/25 bg-card p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-primary">
            Payment required
          </p>
          <h2 className="font-display mt-2 text-2xl font-medium">Complete payment</h2>
        </div>
        <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">
          Your works remain reserved while payment is pending. Complete it here to confirm your
          order.
        </p>
      </div>

      <div className="mt-5 rounded-md border border-wheat-deep/30 bg-accent/50 px-3.5 py-3">
        <div className="flex items-start gap-2.5 text-xs leading-relaxed">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
          <p className="text-foreground">
            Test mode — use card 4242 4242 4242 4242, any future expiry and any 3-digit CVC. No
            real charge will be made.
          </p>
        </div>
      </div>

      {payError ? (
        <Alert variant="destructive" className="mt-5">
          <AlertCircle className="size-4" />
          <AlertTitle>Payment could not be completed</AlertTitle>
          <AlertDescription>{payError}</AlertDescription>
        </Alert>
      ) : null}

      <Form {...form}>
        <form noValidate onSubmit={form.handleSubmit(onSubmit)} className="mt-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="cardholderName"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>
                    Name on card <span aria-hidden="true" className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input autoComplete="cc-name" placeholder="As printed on the card" {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="cardNumber"
              render={({ field }) => (
                <FormItem className="sm:col-span-2">
                  <FormLabel>
                    Card number <span aria-hidden="true" className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="cc-number"
                      placeholder="4242 4242 4242 4242"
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
              name="expiry"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    Expiry (MM/YY) <span aria-hidden="true" className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="cc-exp"
                      placeholder="MM/YY"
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
              name="cvc"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>
                    CVC <span aria-hidden="true" className="text-destructive">*</span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      inputMode="numeric"
                      autoComplete="cc-csc"
                      placeholder="123"
                      className="tnum"
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={submitting}
            className="mt-6 w-full sm:w-auto sm:min-w-[220px]"
          >
            <Lock className="size-4" />
            {submitting ? 'Processing payment…' : 'Pay now'}
          </Button>
        </form>
      </Form>
    </section>
  );
};

export default PendingPaymentPanel;
