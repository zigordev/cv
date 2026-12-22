import { defaultLocale, isLocale, type Locale } from '../i18n/locales.ts';
import { getPathname } from '../i18n/navigation.ts';

export function pageLocale(): Locale {
  const lang = typeof document === 'undefined' ? undefined : document.documentElement.lang;
  return isLocale(lang) ? lang : defaultLocale;
}

export function localized(path: string): string {
  return getPathname({ href: path, locale: pageLocale() });
}

export function go(path: string): void {
  window.location.assign(localized(path));
}
