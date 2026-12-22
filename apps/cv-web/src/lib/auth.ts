import { createNextAuth, type NextAuth } from '@zigordev/auth/next';
import { getLocale } from 'next-intl/server';
import { defaultLocale, type Locale } from '../i18n/locales.ts';
import { getPathname } from '../i18n/navigation.ts';
import { getConfig } from './config.ts';
import { getLogger } from './logger.ts';

const byLocale = new Map<Locale, NextAuth>();

export function getNextAuth(locale: Locale = defaultLocale): NextAuth {
  const known = byLocale.get(locale);
  if (known !== undefined) {
    return known;
  }
  const made = createNextAuth({
    apiUrl: getConfig().API_URL,
    signInPath: getPathname({ href: '/sign-in', locale }),
    logger: getLogger(),
  });
  byLocale.set(locale, made);
  return made;
}

export async function requireUser(returnTo: string) {
  return getNextAuth(await getLocale()).requireUser(returnTo);
}

export async function signedInUser() {
  try {
    return await getNextAuth().getUser();
  } catch (error) {
    getLogger().warn({ event: 'api.unreachable', error });
    return null;
  }
}
