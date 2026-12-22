import { writeFileSync } from 'node:fs';
import { renderContactMessage } from '../src/features/contact-messages/email.ts';

const contactMessage = await renderContactMessage();

writeFileSync(
  new URL('../src/generated/emails.ts', import.meta.url),
  [
    "import type { EmailTemplate } from '@zigordev/email';",
    '',
    `export const contactMessage: EmailTemplate = ${JSON.stringify(contactMessage, null, 2)};`,
    '',
  ].join('\n')
);
