import React from 'react';
import type { Control } from 'react-hook-form';
import {
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import type { CheckoutValues } from './checkout-schema';

interface ContactSectionProps {
  control: Control<CheckoutValues>;
}

const ContactSection: React.FC<ContactSectionProps> = ({ control }) => {
  return (
    <section className="pt-8 first:pt-0">
      <div className="flex items-baseline gap-3 border-b border-border pb-3">
        <span className="tnum text-[11px] uppercase tracking-[0.22em] text-primary">01</span>
        <h2 className="font-display text-2xl font-medium">Contact</h2>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FormField
          control={control}
          name="fullName"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>
                Full name <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input autoComplete="name" placeholder="e.g. Eleanor Whitfield" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Email <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.com"
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="phone"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Phone (optional)</FormLabel>
              <FormControl>
                <Input
                  type="tel"
                  autoComplete="tel"
                  placeholder="For courier notifications"
                  {...field}
                  value={field.value ?? ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        We send order confirmation and tracking updates to this address.
      </p>
    </section>
  );
};

export default ContactSection;
