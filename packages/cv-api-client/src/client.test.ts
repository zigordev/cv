import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { render } from 'cv-client-generator';
import { describe, expect, it } from 'vitest';
import { createCvApiClient } from './index.ts';

const document = new URL('../../../apps/cv-api/openapi.json', import.meta.url);
const schema = new URL('./generated/schema.ts', import.meta.url);

describe('the generated types', () => {
  it('are what the committed OpenAPI file gives. Run pnpm run generate after a change', async () => {
    expect(readFileSync(schema, 'utf8')).toBe(await render(document));
  });
});

describe('openapi-typescript', () => {
  it('still needs TypeScript 5. When this fails, record 0036 says how its exception goes', () => {
    const generator = createRequire(import.meta.resolve('cv-client-generator'));
    const manifest = generator('openapi-typescript/package.json') as {
      readonly version: string;
      readonly peerDependencies: { readonly typescript: string };
    };
    const majors = [...manifest.peerDependencies.typescript.matchAll(/(\d+)(?=\.|\s|$|\b)/g)].map(
      (match) => Number(match[1])
    );

    expect(majors.every((major) => major < 7)).toBe(true);
  });
});

describe('createCvApiClient', () => {
  const message = {
    name: 'Ane Etxeberria',
    email: 'ane@example.org',
    message: 'Kaixo!',
    language: 'eu',
  } as const;

  it('sends a contact message to the address it is given, and reads the answer', async () => {
    const seen: Request[] = [];
    const client = createCvApiClient({
      baseUrl: 'http://api.test',
      fetch: async (request) => {
        seen.push(request as Request);
        return Response.json(
          { requestId: '019b4a7e-0000-8000-8000-000000000000' },
          { status: 202 }
        );
      },
    });

    const { data, response } = await client.POST('/api/v1/contact-messages', { body: message });

    expect(response.status).toBe(202);
    expect(data).toEqual({ requestId: '019b4a7e-0000-8000-8000-000000000000' });
    expect(seen[0]?.method).toBe('POST');
    expect(seen[0]?.url).toBe('http://api.test/api/v1/contact-messages');
    expect(await seen[0]?.json()).toEqual(message);
  });

  it('sends no credentials, because the API holds no accounts', async () => {
    const seen: Request[] = [];
    const client = createCvApiClient({
      baseUrl: 'http://api.test',
      fetch: async (request) => {
        seen.push(request as Request);
        return Response.json(
          { requestId: '019b4a7e-0000-8000-8000-000000000000' },
          { status: 202 }
        );
      },
    });

    await client.POST('/api/v1/contact-messages', { body: message });

    expect(seen[0]?.headers.has('authorization')).toBe(false);
    expect(seen[0]?.headers.has('cookie')).toBe(false);
  });

  it('sends the headers it is given', async () => {
    const seen: Request[] = [];
    const client = createCvApiClient({
      baseUrl: 'http://api.test',
      headers: { 'accept-language': 'eu' },
      fetch: async (request) => {
        seen.push(request as Request);
        return Response.json(
          { requestId: '019b4a7e-0000-8000-8000-000000000000' },
          { status: 202 }
        );
      },
    });

    await client.POST('/api/v1/contact-messages', { body: message });

    expect(seen[0]?.headers.get('accept-language')).toBe('eu');
  });
});
