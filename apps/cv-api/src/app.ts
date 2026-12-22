import { addDatabase, addHealthComponent, createApi } from '@zigordev/api';
import { startEvents } from '@zigordev/events';
import { startFlags } from '@zigordev/flags';
import type { Logger } from '@zigordev/otel';
import { type Config, kafkaOf } from './config.ts';
import { contactMessages } from './features/contact-messages/routes.ts';
import {
  type NotificationTopics,
  notificationOutcomes,
  notificationTopicsOf,
} from './plugins/notifications.ts';

export interface NotificationsTuning {
  readonly topics?: NotificationTopics;
  readonly relayInterval?: number;
}

export interface AppOptions {
  readonly config: Config;
  readonly logger: Logger;
  readonly notifications?: NotificationsTuning;
}

export async function buildApp(options: AppOptions) {
  const { config, logger } = options;
  const service = config.OTEL_SERVICE_NAME;
  const app = await createApi({
    service,
    logger,
    docs: {
      title: 'Cv API',
      description: 'The API of the CV',
      version: '1.0.0',
    },
  });
  const db = addDatabase(app, { url: config.DATABASE_URL });
  const flags = await startFlags({ app: service, file: config.FLAGS_FILE });
  addHealthComponent(app, flags.health);
  app.addHook('onClose', () => flags.stop());
  const topics = options.notifications?.topics ?? notificationTopicsOf(service);
  const kafka = kafkaOf(config);
  if (kafka !== undefined) {
    const relayInterval = options.notifications?.relayInterval;
    const events = startEvents({
      connection: kafka,
      db,
      logger,
      consumers: [notificationOutcomes({ topics, logger })],
      ...(relayInterval === undefined ? {} : { relay: { interval: relayInterval } }),
    });
    addHealthComponent(app, events.health);
    addHealthComponent(app, events.topics);
    app.addHook('onClose', () => events.stop());
  }
  await app.register(contactMessages, {
    prefix: '/api/v1/contact-messages',
    db,
    service,
    requestsTopic: topics.requests,
    inbox: config.CONTACT_INBOX,
  });
  await app.ready();
  return app;
}

export type App = Awaited<ReturnType<typeof buildApp>>;
