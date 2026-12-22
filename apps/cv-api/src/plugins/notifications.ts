import { type ConsumerDefinition, defineConsumer } from '@zigordev/events';
import { outcomeEvents, outcomeTopicOf, requestTopicOf } from '@zigordev/notifications-events';
import type { Logger } from '@zigordev/otel';

export interface NotificationTopics {
  readonly requests: string;
  readonly outcomes: string;
  readonly outcomesGroup: string;
}

export function notificationTopicsOf(app: string): NotificationTopics {
  return {
    requests: requestTopicOf(app),
    outcomes: outcomeTopicOf(app),
    outcomesGroup: `${app}.notification-outcomes`,
  };
}

export interface NotificationOutcomesOptions {
  readonly topics: NotificationTopics;
  readonly logger: Logger;
}

export function notificationOutcomes(options: NotificationOutcomesOptions): ConsumerDefinition {
  const { topics, logger } = options;
  return defineConsumer({
    group: topics.outcomesGroup,
    topics: [topics.outcomes],
    events: [...outcomeEvents],
    handle: async (event) => {
      switch (event.type) {
        case 'email.sent':
          logger.info({
            event: 'email.sent',
            requestId: event.data.requestId,
            attempts: event.data.attempts,
          });
          return;
        case 'email.failed':
          logger.warn({
            event: 'email.failed',
            requestId: event.data.requestId,
            attempts: event.data.attempts,
            reason: event.data.reason,
            smtpCode: event.data.smtpCode,
          });
          return;
      }
    },
  });
}
