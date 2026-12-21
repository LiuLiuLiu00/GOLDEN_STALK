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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { COUNTRY_OPTIONS, type CheckoutValues } from './checkout-schema';

interface AddressSectionProps {
  control: Control<CheckoutValues>;
}

const AddressSection: React.FC<AddressSectionProps> = ({ control }) => {
  return (
    <section className="pt-8">
      <div className="flex items-baseline gap-3 border-b border-border pb-3">
        <span className="tnum text-[11px] uppercase tracking-[0.22em] text-primary">02</span>
        <h2 className="font-display text-2xl font-medium">Shipping address</h2>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <FormField
          control={control}
          name="line1"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>
                Street address <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input autoComplete="address-line1" placeholder="Street and number" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="line2"
          render={({ field }) => (
            <FormItem className="sm:col-span-2">
              <FormLabel>Apartment, suite, etc. (optional)</FormLabel>
              <FormControl>
                <Input
                  autoComplete="address-line2"
                  placeholder="Apartment, studio, floor"
                  {...field}
                  value={field.value ?? ''}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="city"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                City <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input autoComplete="address-level2" placeholder="City" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="region"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                State or region <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input autoComplete="address-level1" placeholder="State or region" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="postalCode"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Postal code <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <FormControl>
                <Input autoComplete="postal-code" placeholder="ZIP or postal code" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={control}
          name="country"
          render={({ field }) => (
            <FormItem>
              <FormLabel>
                Country <span aria-hidden="true" className="text-destructive">*</span>
              </FormLabel>
              <Select value={field.value} onValueChange={field.onChange}>
                <FormControl>
                  <SelectTrigger ref={field.ref} onBlur={field.onBlur} className="w-full">
                    <SelectValue placeholder="Select a country" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  {COUNTRY_OPTIONS.map((country: string) => (
                    <SelectItem key={country} value={country}>
                      {country}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FormMessage />
            </FormItem>
          )}
        />
      </div>
    </section>
  );
};

export default AddressSection;
