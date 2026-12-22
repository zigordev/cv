import { createLogger } from '@zigordev/otel';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { type App, buildApp } from './app.ts';
import { readConfig } from './config.ts';

let app: App;
let lines: string[];

beforeEach(async () => {
  lines = [];
  const config = readConfig({
    OTEL_SERVICE_NAME: 'cv-api',
    DATABASE_URL: 'postgresql://nobody@127.0.0.1:1/nothing',
    CONTACT_INBOX: 'owner@example.com',
  });
  const logger = createLogger({
    service: config.OTEL_SERVICE_NAME,
    destination: { write: (line: string) => lines.push(line) },
  });
  app = await buildApp({ config, logger });
});

afterEach(async () => {
  await app.close();
  vi.unstubAllEnvs();
});

describe('GET /health', () => {
  it('answers 503 error, naming the database, while the database cannot be reached', async () => {
    vi.stubEnv('OTEL_SERVICE_VERSION', '1f3a9c2');
    const response = await app.inject({ method: 'GET', url: '/health' });

    expect(response.statusCode).toBe(503);
    expect(response.json()).toEqual({
      status: 'error',
      service: 'cv-api',
      version: '1f3a9c2',
      components: { db: { status: 'down' }, flags: { status: 'up' } },
    });
  });

  it('writes no log line', async () => {
    await app.inject({ method: 'GET', url: '/health' });

    expect(lines).toEqual([]);
  });
});

describe("the template's examples, sign-in and phones, which the CV leaves out", () => {
  it.each([
    ['GET', '/api/v1/hello'],
    ['GET', '/api/v1/notes'],
    ['GET', '/api/v1/me'],
    ['POST', '/api/v1/devices'],
    ['POST', '/api/auth/sign-in/email'],
    ['GET', '/api/v1/nothing'],
  ] as const)('%s %s answers 404', async (method, url) => {
    const response = await app.inject({ method, url });

    expect(response.statusCode).toBe(404);
  });
});
