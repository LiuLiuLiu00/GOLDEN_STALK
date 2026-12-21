import { z } from 'zod';

export const COUNTRY_OPTIONS: string[] = [
  'United States',
  'Canada',
  'United Kingdom',
  'Australia',
  'Germany',
  'France',
  'Sweden',
  'Japan',
  'Singapore',
  'China',
];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidCardNumber(value: string): boolean {
  const digits = value.replace(/\s+/g, '');
  return /^\d{12,19}$/.test(digits);
}

export function isValidExpiry(value: string): boolean {
  const match = /^(0[1-9]|1[0-2])\/(\d{2})$/.exec(value.trim());
  if (!match) return false;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth() + 1;
  return year > currentYear || (year === currentYear && month >= currentMonth);
}

export function isValidCvc(value: string): boolean {
  return /^\d{3,4}$/.test(value.trim());
}

export const checkoutSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .refine((value) => EMAIL_PATTERN.test(value), 'Enter a valid email address'),
  fullName: z.string().trim().min(2, 'Enter your full name'),
  phone: z.string().trim().optional(),
  line1: z.string().trim().min(1, 'Street address is required'),
  line2: z.string().trim().optional(),
  city: z.string().trim().min(1, 'City is required'),
  region: z.string().trim().min(1, 'State or region is required'),
  postalCode: z.string().trim().min(1, 'Postal code is required'),
  country: z.string().min(1, 'Please select a country'),
  cardholderName: z.string().trim().min(2, 'Enter the name on your card'),
  cardNumber: z.string().refine(isValidCardNumber, 'Enter a 12–19 digit card number'),
  expiry: z.string().refine(isValidExpiry, 'Use MM/YY with a future expiry date'),
  cvc: z.string().refine(isValidCvc, 'Enter the 3 or 4 digit CVC'),
});

export type CheckoutValues = z.input<typeof checkoutSchema>;

export const CHECKOUT_DEFAULT_VALUES: CheckoutValues = {
  email: '',
  fullName: '',
  phone: '',
  line1: '',
  line2: '',
  city: '',
  region: '',
  postalCode: '',
  country: 'United States',
  cardholderName: '',
  cardNumber: '',
  expiry: '',
  cvc: '',
};
