import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@zigordev/ui/ui.css';
import { AppShell } from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { homeOf, isLocale, timeZone } from '../../i18n/locales.ts';
import { environmentOf, getConfig } from '../../lib/config.ts';
import { isAskOn } from '../../lib/flags.ts';
import { pdfPathOf } from '../../print/file.ts';
import { Actions, MenuActions, Profiles } from './bar-actions.tsx';
import { readCv } from './cv.ts';
import { Languages } from './language-selector.client.tsx';
import styles from './layout.module.css';
import { Rum } from './rum.client.tsx';
import { CvTopBar } from './top-bar.client.tsx';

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
  const links = [
    { href: `${home}#experience`, label: cv.nav.experience },
    { href: `${home}#projects`, label: cv.nav.projects },
    { href: `${home}#skills`, label: cv.nav.skills },
  ];
  const pdf = pdfPathOf(locale);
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
              <CvTopBar
                name={cv.name}
                nav={cv.nav}
                links={links}
                languages={
                  <Languages locale={locale} label={language('label')} names={languages} />
                }
                actions={<Actions cv={cv} pdf={pdf} />}
                menuActions={<MenuActions cv={cv} pdf={pdf} />}
                profiles={<Profiles profiles={cv.contact.profiles} note={app('newTab')} />}
                askable={await isAskOn()}
              />
            }
          >
            <div className={styles.page}>{children}</div>
          </AppShell>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
