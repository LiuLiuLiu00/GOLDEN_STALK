import { z } from 'zod';
import { CONTACT_TOPICS } from '@shared/api.interface';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const contactSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Please enter your name (at least 2 characters).')
    .max(120, 'Name must be 120 characters or fewer.'),
  email: z
    .string()
    .trim()
    .min(1, 'Please enter your email address.')
    .max(200, 'Email must be 200 characters or fewer.')
    .refine(
      (value: string) => EMAIL_PATTERN.test(value),
      'Enter a valid email address.',
    ),
  topic: z.enum(CONTACT_TOPICS).default('general'),
  message: z
    .string()
    .trim()
    .min(10, 'Please write at least 10 characters so we can help you properly.')
    .max(2000, 'Message must be 2000 characters or fewer.'),
});

export type ContactFormInput = z.input<typeof contactSchema>;
export type ContactFormOutput = z.output<typeof contactSchema>;

export const CONTACT_DEFAULT_VALUES: ContactFormInput = {
  name: '',
  email: '',
  topic: 'general',
  message: '',
};
