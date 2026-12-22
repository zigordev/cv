import { getRequestConfig } from 'next-intl/server';
import { defaultLocale, isLocale, timeZone } from './locales.ts';
import { messagesOf } from './messages.ts';

export default getRequestConfig(async ({ requestLocale }) => {
  const requested = await requestLocale;
  const locale = isLocale(requested) ? requested : defaultLocale;
  return { locale, messages: messagesOf(locale), timeZone };
});
