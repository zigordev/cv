import type { MetadataRoute } from 'next';
import { defaultLocale, type Locale, locales, pathIn } from '../i18n/locales.ts';
import { getConfig } from '../lib/config.ts';
import { projectPageIds } from './[locale]/projects/[project]/project-pages.ts';

export const dynamic = 'force-dynamic';

export const sitemapPaths: readonly string[] = [
  '/',
  ...projectPageIds.map((id) => `/projects/${id}`),
  '/contact',
  '/privacy',
];

export function sitemapOf(base: string): MetadataRoute.Sitemap {
  const addressOf = (locale: Locale, path: string) => new URL(pathIn(locale, path), base).href;
  return sitemapPaths.flatMap((path) => {
    const languages = {
      ...Object.fromEntries(locales.map((locale) => [locale, addressOf(locale, path)])),
      'x-default': addressOf(defaultLocale, path),
    };
    return locales.map((locale) => ({ url: addressOf(locale, path), alternates: { languages } }));
  });
}

export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapOf(getConfig().APP_URL);
}
