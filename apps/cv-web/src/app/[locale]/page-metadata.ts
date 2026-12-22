import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import { type Locale, locales, pathIn } from '../../i18n/locales.ts';

export const openGraphLocales: Readonly<Record<Locale, string>> = {
  en: 'en_GB',
  es: 'es_ES',
  eu: 'eu_ES',
};

export interface PageMetadata {
  readonly path: string;
  readonly title: string;
  readonly description: string;
  readonly type?: 'website' | 'profile';
}

export async function pageMetadata({
  path,
  title,
  description,
  type = 'website',
}: PageMetadata): Promise<Metadata> {
  const [locale, cv] = await Promise.all([getLocale(), getTranslations('cv')]);
  const url = pathIn(locale, path);
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type,
      siteName: cv('name'),
      title,
      description,
      url,
      locale: openGraphLocales[locale],
      alternateLocale: locales
        .filter((other) => other !== locale)
        .map((other) => openGraphLocales[other]),
    },
    twitter: { card: 'summary_large_image' },
  };
}
