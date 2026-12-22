import {
  EmailFooter,
  EmailHeading,
  EmailLayout,
  type EmailTemplate,
  EmailText,
  renderTemplate,
} from '@zigordev/email/build';
import { createElement as h, type ReactElement } from 'react';

export const contactMessageTexts = {
  subject: 'New message from your CV ({{reference}})',
  preview: '{{name}} wrote to you through your CV',
  heading: '{{name}} wrote to you through your CV',
  message: '{{message}}',
  about:
    '{{name}} wrote from the {{language}} page. Reply to this email to answer: the reply goes to {{email}}.',
  footer:
    "Delete this conversation one year after its last message, as the CV's privacy page promises.",
} as const;

export function ContactMessage(): ReactElement {
  const texts = contactMessageTexts;
  return h(
    EmailLayout,
    { lang: 'en', preview: texts.preview, footer: h(EmailFooter, null, texts.footer) },
    h(EmailHeading, null, texts.heading),
    h('div', { style: { whiteSpace: 'pre-wrap' } }, h(EmailText, null, texts.message)),
    h(EmailText, { tone: 'muted' }, texts.about)
  );
}

export function renderContactMessage(): Promise<EmailTemplate> {
  return renderTemplate(h(ContactMessage), contactMessageTexts.subject);
}
