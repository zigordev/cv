import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@zigordev/ui/ui.css';
import { AppShell, Avatar, HeaderNav, LinkButton, type Place, TopBar } from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { homeOf, isLocale, timeZone } from '../../i18n/locales.ts';
import { environmentOf, getConfig } from '../../lib/config.ts';
import { Link } from '../../lib/link.ts';
import { BottomBar } from './bottom-bar.client.tsx';
import { readCv, readSearch } from './cv.ts';
import { Languages } from './language-selector.client.tsx';
import styles from './layout.module.css';
import { Rum } from './rum.client.tsx';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return { title: t('title'), description: t('description') };
}

export interface LocaleLayoutProps {
  readonly children: ReactNode;
  readonly params: Promise<{ readonly locale: string }>;
}

export default async function LocaleLayout({ children, params }: LocaleLayoutProps) {
  const { locale } = await params;
  if (!isLocale(locale)) {
    notFound();
  }
  await connection();
  const messages = await getMessages();
  const app = await getTranslations('app');
  const language = await getTranslations('language');
  const languages = { en: language('en'), es: language('es'), eu: language('eu') };
  const cv = await readCv();
  const home = homeOf(locale);
  const search = await readSearch(cv, home);
  const links = [
    { href: `${home}#experience`, label: cv.nav.experience },
    { href: `${home}#projects`, label: cv.nav.projects },
    { href: `${home}#skills`, label: cv.nav.skills },
    { href: `${home}#contact`, label: cv.nav.contact },
  ];
  const places: Place[] = [
    { href: `${home}#experience`, label: cv.nav.experience, icon: 'briefcase' },
    { href: `${home}#projects`, label: cv.nav.projects, icon: 'layers' },
    { href: `${home}#contact`, label: cv.nav.contact, icon: 'mail' },
  ];
  const config = getConfig();
  return (
    <html lang={locale} data-product="cv" data-mode="system">
      <body>
        <NextIntlClientProvider locale={locale} messages={messages} timeZone={timeZone}>
          {config.RUM_URL === undefined ? null : (
            <Rum
              url={config.RUM_URL}
              app={config.OTEL_SERVICE_NAME}
              version={config.OTEL_SERVICE_VERSION}
              environment={environmentOf(config.OTEL_RESOURCE_ATTRIBUTES)}
            />
          )}
          <AppShell
            skipLinkLabel={app('skipToContent')}
            topBar={
              <TopBar
                start={
                  <LinkButton render={<Link href="/" />} variant="ghost" tone="neutral">
                    <Avatar name={cv.name} src="/photo" />
                    {cv.name}
                  </LinkButton>
                }
                nav={
                  <HeaderNav label={cv.nav.label} links={links} pathname={home} switchAt={900} />
                }
                end={<Languages locale={locale} label={language('label')} names={languages} />}
              />
            }
            nav={<BottomBar label={cv.nav.label} places={places} search={search} />}
          >
            <div className={styles.page}>
              {children}
              <footer className={styles.footer}>
                <Link href="/privacy">{app('privacy')}</Link>
              </footer>
            </div>
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
