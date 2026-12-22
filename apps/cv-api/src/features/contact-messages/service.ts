import { fillEmail } from '@zigordev/email';
import type { EmailRequest } from '@zigordev/notifications-events';
import { contactMessage } from '../../generated/emails.ts';
import type { ContactMessage, PageLanguage } from './schemas.ts';

export type QueueEmail = (request: EmailRequest, requestId: string) => Promise<void>;

export interface ContactMessagesSettings {
  readonly inbox: string;
  readonly newRequestId: () => string;
  readonly queue: QueueEmail;
}

export type SendOutcome = 'queued' | 'trapped';

export interface SentMessage {
  readonly requestId: string;
  readonly outcome: SendOutcome;
}

export const sendOutcomes: readonly SendOutcome[] = ['queued', 'trapped'];

const languageNames: Record<PageLanguage, string> = {
  en: 'English',
  es: 'Spanish',
  eu: 'Basque',
};

export function contactMessagesService(settings: ContactMessagesSettings) {
  return {
    async send(message: ContactMessage): Promise<SentMessage> {
      const requestId = settings.newRequestId();
      if (message.website !== undefined && message.website.trim() !== '') {
        return { requestId, outcome: 'trapped' };
      }
      const email = fillEmail(contactMessage, {
        name: message.name,
        email: message.email,
        message: message.message,
        language: languageNames[message.language],
        reference: requestId.slice(0, 8),
      });
      await settings.queue(
        {
          to: { email: settings.inbox },
          replyTo: { email: message.email, name: message.name },
          ...email,
          tags: { template: 'contact-message', locale: 'en' },
        },
        requestId
      );
      return { requestId, outcome: 'queued' };
    },
  };
}
