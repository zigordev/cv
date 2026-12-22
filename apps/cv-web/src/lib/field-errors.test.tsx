import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { textsIn } from '../../test/texts.ts';
import { locales } from '../i18n/locales.ts';
import { messagesOf } from '../i18n/messages.ts';
import { useFieldError } from './field-errors.ts';

const problems = [
  undefined,
  'required',
  'email',
  'name-too-long',
  'email-too-long',
  'message-too-long',
  'something-else',
];

function Words() {
  const fieldError = useFieldError();
  return <>{problems.map((problem) => `${fieldError(problem) ?? 'none'}|`)}</>;
}

describe('the words for a field that fails', () => {
  it('name each problem in the chosen language, with the limit of each field', () => {
    for (const locale of locales) {
      const t = textsIn(locale);

      const html = renderToStaticMarkup(
        <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
          <Words />
        </NextIntlClientProvider>
      );

      expect(html.split('|').filter((part) => part !== '')).toEqual([
        'none',
        t('fields.required'),
        t('fields.email'),
        t('fields.tooLong', { max: 200 }),
        t('fields.tooLong', { max: 254 }),
        t('fields.tooLong', { max: 5000 }),
        t('fields.invalid'),
      ]);
    }
  });
});
