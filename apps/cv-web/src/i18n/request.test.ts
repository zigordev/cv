import { describe, expect, it } from 'vitest';
import { messagesOf } from './messages.ts';

interface Config {
  readonly locale: string;
  readonly messages: unknown;
  readonly timeZone: string;
}

type Make = (params: { readonly requestLocale: Promise<string | undefined> }) => Promise<Config>;

async function configFor(requested: string | undefined): Promise<Config> {
  const { default: config } = await import('./request.ts');
  return (config as unknown as Make)({ requestLocale: Promise.resolve(requested) });
}

describe('the request config', () => {
  it('gives the language of the address and its messages', async () => {
    const config = await configFor('es');

    expect(config.locale).toBe('es');
    expect(config.timeZone).toBe('UTC');
    expect(config.messages).toBe(messagesOf('es'));
  });

  it('gives English for an address without a language the app knows', async () => {
    for (const requested of [undefined, 'fr', 'es-ES']) {
      const config = await configFor(requested);

      expect(config.locale).toBe('en');
      expect(config.messages).toBe(messagesOf('en'));
    }
  });
});
