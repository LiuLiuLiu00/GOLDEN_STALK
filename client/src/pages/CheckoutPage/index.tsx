import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, type SubmitHandler } from 'react-hook-form';
import { AlertCircle, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { useCart } from '@client/src/context/CartContext';
import { useCreateOrder, usePayOrder } from '@client/src/hooks/use-store';
import { getApiErrorMessage } from '@client/src/lib/api-error';
import { rememberOrderEmail } from '@client/src/lib/order-storage';
import { trackEvent } from '@client/src/lib/analytics';
import EmptyBag from '@client/src/pages/CartPage/components/EmptyBag';
import type {
  CreateOrderItemInput,
  CreateOrderRequest,
  CustomerInfo,
  PayOrderRequest,
  ShippingAddress,
} from '@shared/api.interface';
import AddressSection from './components/AddressSection';
import CheckoutSummary from './components/CheckoutSummary';
import ContactSection from './components/ContactSection';
import PaymentSection from './components/PaymentSection';
import {
  CHECKOUT_DEFAULT_VALUES,
  checkoutSchema,
  type CheckoutValues,
} from './components/checkout-schema';

const CONTAINER = 'mx-auto w-full max-w-[1280px] px-5 py-12 sm:px-8 sm:py-16 lg:px-12 lg:py-20';

const CheckoutPage: React.FC = () => {
  const navigate = useNavigate();
  const { lines, isReady, clearCart } = useCart();
  const createOrder = useCreateOrder();
  const payOrder = usePayOrder();
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const trackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (!isReady || lines.length === 0 || trackedCheckoutRef.current) return;
    trackedCheckoutRef.current = true;
    void trackEvent('begin_checkout', {
      pagePath: '/checkout',
      pageTitle: 'Checkout',
      metadata: { itemCount: lines.length },
    });
  }, [isReady, lines.length]);

  const form = useForm<CheckoutValues, unknown, CheckoutValues>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: CHECKOUT_DEFAULT_VALUES,
    mode: 'onTouched',
  });

  const onSubmit: SubmitHandler<CheckoutValues> = async (data) => {
    if (submitting) return;
    setSubmitting(true);
    setFormError('');

    const email: string = data.email.trim().toLowerCase();
    const fullName: string = data.fullName.trim();
    const phone: string = data.phone?.trim() ?? '';
    const customer: CustomerInfo = phone
      ? { fullName, email, phone }
      : { fullName, email };

    const line2: string = data.line2?.trim() ?? '';
    const shippingAddress: ShippingAddress = line2
      ? {
          line1: data.line1.trim(),
          line2,
          city: data.city.trim(),
          region: data.region.trim(),
          postalCode: data.postalCode.trim(),
          country: data.country,
        }
      : {
          line1: data.line1.trim(),
          city: data.city.trim(),
          region: data.region.trim(),
          postalCode: data.postalCode.trim(),
          country: data.country,
        };

    const items: CreateOrderItemInput[] = lines.map((line) => ({
      productId: line.productId,
      quantity: line.quantity,
    }));

    const orderRequest: CreateOrderRequest = {
      items,
      customer,
      shippingAddress,
    };
    const orderedLines = [...lines];

    let orderNumber = '';
    let orderTotalCents = 0;
    let orderCurrency = 'USD';
    try {
      const created = await createOrder.mutateAsync(orderRequest);
      orderNumber = created.orderNumber;
      orderTotalCents = created.totalCents;
      orderCurrency = created.currency;
      void trackEvent('order_created', {
        pagePath: '/checkout',
        pageTitle: 'Checkout',
        orderNumber,
        valueCents: orderTotalCents,
        currency: orderCurrency,
        metadata: { itemCount: orderedLines.length },
      });
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'We could not place your order. Please review your details and try again.',
      );
      setFormError(message);
      toast.error(message);
      setSubmitting(false);
      return;
    }

    rememberOrderEmail(orderNumber, email);

    const payRequest: PayOrderRequest = {
      email,
      cardNumber: data.cardNumber.replace(/\s+/g, ''),
      cardholderName: data.cardholderName.trim(),
      expiry: data.expiry.trim(),
      cvc: data.cvc.trim(),
    };

    try {
      await payOrder.mutateAsync({ orderNumber, body: payRequest });
      const confirmationPath = `/order/${orderNumber}`;
      void trackEvent('payment_completed', {
        pagePath: confirmationPath,
        pageTitle: 'Order confirmation',
        orderNumber,
        valueCents: orderTotalCents,
        currency: orderCurrency,
        metadata: { itemCount: orderedLines.length },
      });
      orderedLines.forEach((line) => {
        void trackEvent('product_purchased', {
          pagePath: confirmationPath,
          pageTitle: 'Order confirmation',
          productId: line.productId,
          productSlug: line.slug,
          productName: line.name,
          valueCents: line.priceCents * line.quantity,
          currency: orderCurrency,
          orderNumber,
        });
      });
      clearCart();
      toast.success('Payment received — your order is confirmed.');
      navigate(confirmationPath, { replace: true });
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'Payment could not be completed. Your order is reserved — you can try payment again from your order page.',
      );
      toast.error(message);
      clearCart();
      navigate(`/order/${orderNumber}`, { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  if (!isReady) {
    return (
      <section className={CONTAINER}>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Secure Checkout
        </p>
        <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">Checkout</h1>
      </section>
    );
  }

  if (lines.length === 0) {
    return (
      <section className={CONTAINER}>
        <EmptyBag />
      </section>
    );
  }

  return (
    <section className={CONTAINER}>
      <header>
        <p className="text-[11px] font-medium uppercase tracking-[0.24em] text-primary">
          Secure Checkout
        </p>
        <h1 className="font-display mt-3 text-4xl font-medium sm:text-5xl">Checkout</h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">
          A few details and your works are on their way.{' '}
          <Link
            to="/cart"
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Return to bag
          </Link>
        </p>
      </header>

      <div className="mt-10 grid gap-10 lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
        <div>
          {formError ? (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="size-4" />
              <AlertTitle>We could not complete that step</AlertTitle>
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          ) : null}

          <Form {...form}>
            <form noValidate onSubmit={form.handleSubmit(onSubmit)}>
              <ContactSection control={form.control} />
              <AddressSection control={form.control} />
              <PaymentSection control={form.control} />

              <div className="mt-8 border-t border-border pt-6">
                <Button
                  type="submit"
                  size="lg"
                  disabled={submitting}
                  className="w-full sm:w-auto sm:min-w-[260px]"
                >
                  <Lock className="size-4" />
                  {submitting ? 'Processing payment…' : 'Place order & pay'}
                </Button>
                <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
                  Your card is checked and only its brand and last four digits are kept with the
                  order. You will receive confirmation by email.
                </p>
              </div>
            </form>
          </Form>
        </div>

        <CheckoutSummary />
      </div>
    </section>
  );
};

export default CheckoutPage;
