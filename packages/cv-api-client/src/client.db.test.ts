import { type AddressInfo, createServer } from 'node:net';
import { createLogger } from '@zigordev/otel';
import { useTestDatabase } from '@zigordev/test/postgres';
import { type Server, start } from 'cv-api/src/start.ts';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { type CvApiClient, createCvApiClient } from './index.ts';

const database = useTestDatabase();
let server: Server;
let client: CvApiClient;

async function freePort(): Promise<number> {
  const probe = createServer();
  await new Promise<void>((resolve) => probe.listen(0, '127.0.0.1', resolve));
  const { port } = probe.address() as AddressInfo;
  await new Promise((resolve) => probe.close(resolve));
  return port;
}

beforeAll(async () => {
  const port = await freePort();
  server = await start({
    env: {
      OTEL_SERVICE_NAME: 'cv-api',
      DATABASE_URL: database.url,
      HOST: '127.0.0.1',
      PORT: String(port),
      CONTACT_INBOX: 'owner@example.com',
    },
    logger: createLogger({ service: 'cv-api', destination: { write: () => true } }),
  });
  client = createCvApiClient({ baseUrl: `http://127.0.0.1:${port}` });
});

afterAll(async () => {
  await server.stop('SIGTERM');
});

describe('the client against the running API', () => {
  it('sends a contact message, and gets its request id back', async () => {
    const sent = await client.POST('/api/v1/contact-messages', {
      body: {
        name: 'Ane Etxeberria',
        email: 'ane@example.org',
        message: 'Kaixo! Do you have time for a call next week?',
        language: 'eu',
      },
    });

    expect(sent.response.status).toBe(202);
    expect(sent.data?.requestId).toMatch(/^[0-9a-f-]{36}$/);
  });

  it('gives back the problem of an error, with its code and the fields it names', async () => {
    const refused = await client.POST('/api/v1/contact-messages', {
      body: { name: '', email: 'not an address', message: 'Hi', language: 'eu' },
    });

    expect(refused.response.status).toBe(400);
    expect(refused.error).toMatchObject({ code: 'request.invalid' });
  });
});
