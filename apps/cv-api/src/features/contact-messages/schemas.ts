import { mailboxSchema } from '@zigordev/notifications-events';
import * as z from 'zod';

export const pageLanguages = ['en', 'es', 'eu'] as const;

export type PageLanguage = (typeof pageLanguages)[number];

const textWithLineBreaks = /^(?:[\t\n\r]|\P{Cc})*$/u;

export const contactMessageBody = z.strictObject({
  name: mailboxSchema.shape.name.unwrap(),
  email: mailboxSchema.shape.email,
  message: z
    .string()
    .trim()
    .min(1)
    .max(5000)
    .regex(
      textWithLineBreaks,
      'must not contain control characters other than tabs and line breaks'
    ),
  language: z.enum(pageLanguages),
  website: z.string().max(200).optional(),
});

export type ContactMessage = z.output<typeof contactMessageBody>;

export const contactMessageAccepted = z.object({ requestId: z.uuid() });
