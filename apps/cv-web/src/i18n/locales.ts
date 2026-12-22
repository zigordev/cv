export const locales = ['en', 'es', 'eu'] as const;

export type Locale = (typeof locales)[number];

export const defaultLocale: Locale = 'en';

export const timeZone = 'UTC';

export function isLocale(value: unknown): value is Locale {
  return typeof value === 'string' && (locales as readonly string[]).includes(value);
}

export function homeOf(locale: Locale): string {
  return locale === defaultLocale ? '/' : `/${locale}`;
}

export function pathIn(locale: Locale, path: string): string {
  return path === '/' ? homeOf(locale) : `${locale === defaultLocale ? '' : `/${locale}`}${path}`;
}
