import { z } from 'zod';
import {
  isValidCardNumber,
  isValidCvc,
  isValidExpiry,
} from '@client/src/pages/CheckoutPage/components/checkout-schema';

export const paySchema = z.object({
  cardholderName: z.string().trim().min(2, 'Enter the name on your card'),
  cardNumber: z.string().refine(isValidCardNumber, 'Enter a 12–19 digit card number'),
  expiry: z.string().refine(isValidExpiry, 'Use MM/YY with a future expiry date'),
  cvc: z.string().refine(isValidCvc, 'Enter the 3 or 4 digit CVC'),
});

export type PayFormValues = z.input<typeof paySchema>;
