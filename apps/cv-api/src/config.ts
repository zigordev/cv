import { fileURLToPath } from 'node:url';
import { type Env, loadConfig } from '@zigordev/config';
import { type KafkaConnection, kafkaSettings } from '@zigordev/events';
import { flagsSettings } from '@zigordev/flags';
import * as z from 'zod';

const service = {
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  OTEL_SERVICE_NAME: z.string().min(1),
  OTEL_SERVICE_VERSION: z.string().min(1).optional(),
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/ }),
};

const kafka = {
  KAFKA_BROKERS: kafkaSettings.KAFKA_BROKERS.optional(),
  KAFKA_USERNAME: kafkaSettings.KAFKA_USERNAME.optional(),
  KAFKA_PASSWORD: kafkaSettings.KAFKA_PASSWORD.optional(),
};

const kafkaVariables = ['KAFKA_BROKERS', 'KAFKA_USERNAME', 'KAFKA_PASSWORD'] as const;

export const askEfforts = ['low', 'medium', 'high', 'xhigh', 'max'] as const;

function emptyAsMissing(value: unknown): unknown {
  return value === '' ? undefined : value;
}

const ask = {
  ANTHROPIC_API_KEY: z.preprocess(emptyAsMissing, z.string().min(1).optional()),
  ASK_MODEL: z.string().min(1).default('claude-sonnet-5-6'),
  ASK_EFFORT: z.enum(askEfforts).default('low'),
  ASK_MONTHLY_BUDGET_USD: z.coerce.number().positive().max(1000).default(5),
};

interface Settings {
  readonly KAFKA_BROKERS?: readonly string[] | undefined;
  readonly KAFKA_USERNAME?: string | undefined;
  readonly KAFKA_PASSWORD?: string | undefined;
}

function checkKafka(settings: Settings, context: z.core.$RefinementCtx): void {
  const given = kafkaVariables.filter((variable) => settings[variable] !== undefined);
  if (given.length === 0) {
    return;
  }
  for (const variable of kafkaVariables) {
    if (settings[variable] === undefined) {
      context.addIssue({
        code: 'custom',
        path: [variable],
        message: `is needed with ${given.join(' and ')}, to reach Kafka`,
      });
    }
  }
}

const schema = z
  .object({
    ...service,
    ...kafka,
    ...ask,
    CONTACT_INBOX: z.email().max(254),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    HOST: z.string().min(1).default('0.0.0.0'),
    FLAGS_FILE: flagsSettings.FLAGS_FILE.default(
      fileURLToPath(new URL('../flags.json', import.meta.url))
    ),
  })
  .superRefine(checkKafka);

const migrateSchema = z.object({
  ...service,
  DATABASE_ADMIN_URL: z.url({ protocol: /^postgres(ql)?$/ }).optional(),
});

export type Config = z.output<typeof schema>;

export function kafkaOf(config: Config): KafkaConnection | undefined {
  if (
    config.KAFKA_BROKERS === undefined ||
    config.KAFKA_USERNAME === undefined ||
    config.KAFKA_PASSWORD === undefined
  ) {
    return undefined;
  }
  return {
    clientId: config.OTEL_SERVICE_NAME,
    brokers: config.KAFKA_BROKERS,
    username: config.KAFKA_USERNAME,
    password: config.KAFKA_PASSWORD,
  };
}

export type MigrateConfig = z.output<typeof migrateSchema>;

export function readConfig(env: Env = process.env): Config {
  return loadConfig(schema, { env });
}

export function readMigrateConfig(env: Env = process.env): MigrateConfig {
  return loadConfig(migrateSchema, { env });
}
