import { createEnvelope, type Database, type HandleContext } from '@zigordev/events';
import { emailFailed, emailSent } from '@zigordev/notifications-events';
import { createLogger } from '@zigordev/otel';
import { captureLogs } from '@zigordev/test/app';
import { describe, expect, it } from 'vitest';
import { notificationOutcomes, notificationTopicsOf } from './notifications.ts';

const topics = notificationTopicsOf('cv-api');
const context: HandleContext = {
  tx: {} as Database,
  topic: topics.outcomes,
  partition: 0,
  offset: 0n,
  attempt: 1,
};
const requestId = '0193a1b2-c3d4-7e5f-8a9b-0c1d2e3f4a5b';
const at = '2026-12-10T10:00:00.000Z';

function consumer() {
  const logs = captureLogs();
  const outcomes = notificationOutcomes({
    topics,
    logger: createLogger({ service: 'test', destination: logs }),
  });
  return { consumer: outcomes, logs };
}

describe('notificationTopicsOf', () => {
  it('names the topics of the app and the one group that reads every outcome', () => {
    expect(notificationTopicsOf('cv-api')).toEqual({
      requests: 'notifications.requests.cv-api',
      outcomes: 'notifications.outcomes.cv-api',
      outcomesGroup: 'cv-api.notification-outcomes',
    });
  });
});

describe('notificationOutcomes', () => {
  it("reads the outcome topic of the app, in a group of its own, for its emails' outcomes", () => {
    const { consumer: outcomes } = consumer();

    expect(outcomes.group).toBe('cv-api.notification-outcomes');
    expect(outcomes.topics).toEqual(['notifications.outcomes.cv-api']);
    expect(outcomes.events.map((event) => event.type)).toEqual(['email.sent', 'email.failed']);
  });

  it('logs a sent email as information, and a failed one as a warning with its reason', async () => {
    const { consumer: outcomes, logs } = consumer();

    await outcomes.handle(
      createEnvelope(emailSent, { requestId, sentAt: at, attempts: 1 }),
      context
    );
    await outcomes.handle(
      createEnvelope(emailFailed, {
        requestId,
        failedAt: at,
        attempts: 1,
        reason: 'rejected',
        smtpCode: 550,
      }),
      context
    );

    expect(logs.find('email.sent')).toEqual([
      expect.objectContaining({ level: 'info', requestId, attempts: 1 }),
    ]);
    expect(logs.find('email.failed')).toEqual([
      expect.objectContaining({
        level: 'warn',
        requestId,
        attempts: 1,
        reason: 'rejected',
        smtpCode: 550,
      }),
    ]);
  });
});
