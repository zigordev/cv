import { randomUUID } from 'node:crypto';
import { metrics } from '@opentelemetry/api';
import { type ApiPlugin, limitEachCaller, problemResponses } from '@zigordev/api';
import { addToOutbox, type Database } from '@zigordev/events';
import { emailRequested } from '@zigordev/notifications-events';
import { createCounterAtZero } from '@zigordev/otel';
import { requestIdOf } from '../../plugins/emails.ts';
import { contactMessageAccepted, contactMessageBody } from './schemas.ts';
import { contactMessagesService, type QueueEmail, sendOutcomes } from './service.ts';

export interface ContactMessagesOptions {
  readonly db: Database;
  readonly service: string;
  readonly requestsTopic: string;
  readonly inbox: string;
}

export const contactMessageLimit = { max: 5, windowMs: 3_600_000 };

function failureOf(error: unknown): string {
  const cause = error instanceof Error && error.cause !== undefined ? error.cause : error;
  if (typeof cause === 'object' && cause !== null && 'code' in cause) {
    return String(cause.code);
  }
  return cause instanceof Error ? cause.name : 'unknown';
}

function queueThrough(db: Database, topic: string): QueueEmail {
  return async (data, id) => {
    try {
      await addToOutbox(db, { topic, event: emailRequested, data, id });
    } catch (error) {
      throw new Error(`The outbox refused a contact message: ${failureOf(error)}`);
    }
  };
}

export const contactMessages: ApiPlugin<ContactMessagesOptions> = async (app, options) => {
  const service = contactMessagesService({
    inbox: options.inbox,
    newRequestId: () => requestIdOf(options.service, randomUUID()),
    queue: queueThrough(options.db, options.requestsTopic),
  });
  const messages = createCounterAtZero(
    metrics.getMeter(options.service),
    'cv.contact.messages',
    {
      description: 'Messages sent through the contact form: queued for the owner, or trapped',
      unit: '{message}',
    },
    sendOutcomes.map((outcome) => ({ outcome }))
  );

  app.post(
    '',
    {
      config: { public: true },
      preHandler: limitEachCaller(app, contactMessageLimit),
      schema: {
        summary: 'Send a message to the owner',
        description:
          'Emails the message to the owner through the notifications service, with the sender as the address that answers go to. Each visitor may send five an hour. The answer comes before the email: it reaches the inbox within a minute.',
        tags: ['contact'],
        operationId: 'sendContactMessage',
        body: contactMessageBody,
        response: { 202: contactMessageAccepted, ...problemResponses(400, 429) },
      },
    },
    async (request, reply) => {
      const { requestId, outcome } = await service.send(request.body);
      messages.add(1, { outcome });
      request.log.info(
        outcome === 'queued'
          ? { event: 'email.requested', requestId, template: 'contact-message' }
          : { event: 'contact.message_trapped', requestId }
      );
      return reply.code(202).send({ requestId });
    }
  );
};
