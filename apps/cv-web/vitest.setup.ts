import { afterEach, vi } from 'vitest';
import { testFlags } from './test/flags.ts';
import { testLocale } from './test/locale.ts';

vi.mock('next-intl/server', async () => {
  const { createFormatter, createTranslator } = await import('next-intl');
  const { messagesOf } = await import('./src/i18n/messages.ts');
  const { timeZone } = await import('./src/i18n/locales.ts');
  type Locale = typeof testLocale.current;
  const translator = (locale: Locale, namespace?: string) =>
    createTranslator({
      locale,
      messages: messagesOf(locale),
      timeZone,
      ...(namespace === undefined ? {} : { namespace }),
    } as Parameters<typeof createTranslator>[0]);
  return {
    getLocale: async () => testLocale.current,
    getMessages: async () => messagesOf(testLocale.current),
    getTranslations: async (options?: string | { locale: Locale; namespace?: string }) =>
      typeof options === 'object'
        ? translator(options.locale, options.namespace)
        : translator(testLocale.current, options),
    getFormatter: async () => createFormatter({ locale: testLocale.current, timeZone }),
    getRequestConfig: <T>(make: T) => make,
  };
});

vi.mock('next/server', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  connection: async () => undefined,
}));

vi.mock('./src/lib/flags.ts', async () => {
  const { testFlags: flags } = await import('./test/flags.ts');
  return {
    askFlag: 'cv-ask',
    isAskOn: async () => flags.askOn,
    webFlags: async () => ({}),
    stopWebFlags: async () => undefined,
  };
});

afterEach(() => {
  testLocale.current = 'en';
  testFlags.askOn = false;
});
