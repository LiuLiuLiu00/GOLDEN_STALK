import React from 'react';
import type { Control } from 'react-hook-form';
import { FlaskConical } from 'lucide-react';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { CheckoutValues } from './checkout-schema';

interface PaymentSectionProps {
  control: Control<CheckoutValues>;
}

const PaymentSection: React.FC<PaymentSectionProps> = ({ control }) => {
  return (
    <section className="pt-8">
      <div className="flex items-baseline gap-3 border-b border-border pb-3">
        <span className="tnum text-[11px] uppercase tracking-[0.22em] text-primary">03</span>
        <h2 className="font-display text-2xl font-medium">Payment</h2>
      </div>

      <div className="mt-5 rounded-lg border border-wheat-deep/35 bg-accent/50 px-4 py-3.5">
        <div className="flex items-start gap-2.5">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-wheat-deep" />
          <div className="space-y-1 text-sm leading-relaxed">
            <p className="text-foreground">
              Test mode — no real charge will be made. Use 4242 4242 4242 4242, any future
              expiry and any 3-digit CVC.
            </p>
            <p className="text-xs text-muted-foreground">
              To preview a declined payment, use card number 4000 0000 0000 0002.
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FormField
          control={control}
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
          control={control}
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
          control={control}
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
          control={control}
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

      <p className="mt-3 text-xs text-muted-foreground">
        Only the card brand and last four digits are kept with your order for reference.
      </p>
    </section>
  );
};

export default PaymentSection;
