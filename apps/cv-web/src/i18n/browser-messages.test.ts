import { globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { browserMessagesOf, browserNamespaces } from './browser-messages.ts';
import { locales } from './locales.ts';
import { messagesOf } from './messages.ts';

const src = fileURLToPath(new URL('..', import.meta.url));

describe('the texts a page sends to the browser', () => {
  it('are the ones that code in the browser asks for, and no others', () => {
    const asked = globSync('**/*.{ts,tsx}', { cwd: src })
      .filter((file) => !file.includes('.test.'))
      .flatMap((file) => [
        ...readFileSync(`${src}/${file}`, 'utf8').matchAll(/useTranslations\('([^'.]+)/g),
      ])
      .map(([, namespace]) => namespace);

    expect([...new Set(asked)].sort()).toEqual([...browserNamespaces]);
  });

  it('are taken whole from the language of the page', () => {
    for (const locale of locales) {
      const messages = messagesOf(locale);
      const sent = browserMessagesOf(messages);
      expect(Object.keys(sent)).toEqual([...browserNamespaces]);
      for (const namespace of browserNamespaces) {
        expect(sent[namespace]).toBe(messages[namespace]);
      }
    }
  });
});
