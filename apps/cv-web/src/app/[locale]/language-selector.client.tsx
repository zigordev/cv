'use client';

import { LanguageSelector } from '@zigordev/ui';
import { type Locale, locales } from '../../i18n/locales.ts';
import { getPathname, usePathname, useSearchParams } from '../../i18n/navigation.ts';

export interface LanguagesProps {
  readonly locale: Locale;
  readonly label: string;
  readonly names: Readonly<Record<Locale, string>>;
}

export function Languages({ locale, label, names }: LanguagesProps) {
  const pathname = usePathname();
  const query = Object.fromEntries(useSearchParams());
  return (
    <LanguageSelector
      label={label}
      value={locale}
      languages={locales.map((value) => ({
        value,
        label: names[value],
        href: getPathname({ href: { pathname, query }, locale: value }),
      }))}
    />
  );
}
