import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { parseEnv } from 'node:util';
import { ConfigError } from '@zigordev/config';
import { describe, expect, it } from 'vitest';
import { kafkaOf, readConfig, readMigrateConfig } from './config.ts';

const development = parseEnv(readFileSync(new URL('../.env.development', import.meta.url), 'utf8'));
const database = 'postgresql://cv_api@127.0.0.1:5436/cv_api';
const inbox = 'owner@example.com';

function issues(read: () => unknown): string[] {
  try {
    read();
  } catch (error) {
    return (error as ConfigError).issues.map((issue) => issue.variable);
  }
  return [];
}

describe('readConfig', () => {
  it("needs the name of the service, the database and the owner's inbox, and fills in the rest", () => {
    expect(
      readConfig({ OTEL_SERVICE_NAME: 'cv-api', DATABASE_URL: database, CONTACT_INBOX: inbox })
    ).toEqual({
      PORT: 3000,
      HOST: '0.0.0.0',
      LOG_LEVEL: 'info',
      OTEL_SERVICE_NAME: 'cv-api',
      DATABASE_URL: database,
      CONTACT_INBOX: inbox,
      FLAGS_FILE: fileURLToPath(new URL('../flags.json', import.meta.url)),
      ASK_MODEL: 'claude-sonnet-5-6',
      ASK_EFFORT: 'low',
      ASK_MONTHLY_BUDGET_USD: 5,
    });
  });

  it('refuses to start without a name, a database or an inbox, or with a port that is none', () => {
    expect(issues(() => readConfig({ PORT: '70000' }))).toEqual([
      'OTEL_SERVICE_NAME',
      'DATABASE_URL',
      'CONTACT_INBOX',
      'PORT',
    ]);
  });

  it('refuses an inbox that is no email address, or one longer than an address can be', () => {
    const named = { OTEL_SERVICE_NAME: 'cv-api', DATABASE_URL: database };
    expect(issues(() => readConfig({ ...named, CONTACT_INBOX: 'owner' }))).toEqual([
      'CONTACT_INBOX',
    ]);
    expect(issues(() => readConfig({ ...named, CONTACT_INBOX: '' }))).toEqual(['CONTACT_INBOX']);
    expect(
      issues(() => readConfig({ ...named, CONTACT_INBOX: `${'a'.repeat(243)}@example.com` }))
    ).toEqual(['CONTACT_INBOX']);
  });

  it('refuses a database address that is not PostgreSQL', () => {
    expect(
      issues(() =>
        readConfig({
          OTEL_SERVICE_NAME: 'cv-api',
          DATABASE_URL: 'mysql://db/x',
          CONTACT_INBOX: inbox,
        })
      )
    ).toEqual(['DATABASE_URL']);
  });

  it('reads the environment of the process when it is given none', () => {
    expect(() => readConfig()).toThrow(ConfigError);
    expect(() => readMigrateConfig()).toThrow(ConfigError);
  });
});

const base = { OTEL_SERVICE_NAME: 'cv-api', DATABASE_URL: database, CONTACT_INBOX: inbox };

describe("Ask's settings", () => {
  it('take the key, the model, the effort and the monthly budget', () => {
    expect(
      readConfig({
        ...base,
        ANTHROPIC_API_KEY: 'sk-ant-not-a-real-key',
        ASK_MODEL: 'claude-haiku-5-5',
        ASK_EFFORT: 'medium',
        ASK_MONTHLY_BUDGET_USD: '4.5',
      })
    ).toMatchObject({
      ANTHROPIC_API_KEY: 'sk-ant-not-a-real-key',
      ASK_MODEL: 'claude-haiku-5-5',
      ASK_EFFORT: 'medium',
      ASK_MONTHLY_BUDGET_USD: 4.5,
    });
  });

  it('leave Ask without a key when the key is empty, as an unset secret arrives', () => {
    expect(readConfig({ ...base, ANTHROPIC_API_KEY: '' }).ANTHROPIC_API_KEY).toBeUndefined();
  });

  it('refuse an effort the API does not know, and a budget that is none or too large', () => {
    expect(issues(() => readConfig({ ...base, ASK_EFFORT: 'none' }))).toEqual(['ASK_EFFORT']);
    expect(issues(() => readConfig({ ...base, ASK_MONTHLY_BUDGET_USD: '0' }))).toEqual([
      'ASK_MONTHLY_BUDGET_USD',
    ]);
    expect(issues(() => readConfig({ ...base, ASK_MONTHLY_BUDGET_USD: '5000' }))).toEqual([
      'ASK_MONTHLY_BUDGET_USD',
    ]);
  });
});
const kafka = {
  KAFKA_BROKERS: 'kafka:9092',
  KAFKA_USERNAME: 'cv-api',
  KAFKA_PASSWORD: 'local-only-cv-api',
};

describe('the Kafka settings', () => {
  it('leave Kafka off when none is given', () => {
    expect(kafkaOf(readConfig(base))).toBeUndefined();
  });

  it('reach Kafka as the app, with all three', () => {
    expect(kafkaOf(readConfig({ ...base, ...kafka, KAFKA_BROKERS: 'one:9092, two:9093' }))).toEqual(
      {
        clientId: 'cv-api',
        brokers: ['one:9092', 'two:9093'],
        username: 'cv-api',
        password: 'local-only-cv-api',
      }
    );
  });

  it('refuse some of them without the others', () => {
    expect(issues(() => readConfig({ ...base, KAFKA_BROKERS: 'kafka:9092' }))).toEqual([
      'KAFKA_USERNAME',
      'KAFKA_PASSWORD',
    ]);
    expect(issues(() => readConfig({ ...base, ...kafka, KAFKA_PASSWORD: '' }))).toEqual([
      'KAFKA_PASSWORD',
    ]);
  });

  it('refuse a broker that is no host and port', () => {
    expect(issues(() => readConfig({ ...base, ...kafka, KAFKA_BROKERS: 'kafka' }))).toEqual([
      expect.stringMatching(/^KAFKA_BROKERS/),
    ]);
  });
});

describe('readMigrateConfig', () => {
  it('takes the address of the app and, when there is one, the address of the superuser', () => {
    expect(
      readMigrateConfig({
        OTEL_SERVICE_NAME: 'cv-api-migrate',
        DATABASE_URL: database,
        DATABASE_ADMIN_URL: 'postgresql://postgres@127.0.0.1:5436/postgres',
        KAFKA_PASSWORD: 'not read here',
      })
    ).toEqual({
      LOG_LEVEL: 'info',
      OTEL_SERVICE_NAME: 'cv-api-migrate',
      DATABASE_URL: database,
      DATABASE_ADMIN_URL: 'postgresql://postgres@127.0.0.1:5436/postgres',
    });
  });
});

describe('the settings of pnpm dev', () => {
  it('pass the same check as in the container, and keep the server on this Mac', () => {
    expect(readConfig(development)).toMatchObject({
      PORT: 3000,
      HOST: '127.0.0.1',
      OTEL_SERVICE_NAME: 'cv-api',
      OTEL_SERVICE_VERSION: 'dev',
      DATABASE_URL: expect.stringMatching(
        /^postgresql:\/\/cv_api:[^@]+@127\.0\.0\.1:5436\/cv_api$/
      ),
      CONTACT_INBOX: 'contact@example.com',
    });
  });

  it('reach Kafka on this Mac as the app', () => {
    expect(kafkaOf(readConfig(development))).toMatchObject({
      brokers: ['localhost:9094'],
      username: 'cv-api',
    });
  });

  it('send the telemetry to the agent on this Mac, and give up on a send within a second', () => {
    expect(development).toMatchObject({
      OTEL_EXPORTER_OTLP_ENDPOINT: 'http://127.0.0.1:4318',
      OTEL_EXPORTER_OTLP_TIMEOUT: '1000',
      OTEL_RESOURCE_ATTRIBUTES: 'deployment.environment.name=local',
    });
  });
});
