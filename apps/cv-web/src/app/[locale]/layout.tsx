import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@zigordev/ui/ui.css';
import './look.css';
import { AppShell } from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { browserMessagesOf } from '../../i18n/browser-messages.ts';
import { isLocale, timeZone } from '../../i18n/locales.ts';
import { messagesOf } from '../../i18n/messages.ts';
import { environmentOf, getConfig } from '../../lib/config.ts';
import { isAskOn } from '../../lib/flags.ts';
import { pdfPathOf } from '../../print/file.ts';
import { Actions, MenuActions, Profiles } from './bar-actions.tsx';
import { readCv } from './cv.ts';
import { Languages } from './language-selector.client.tsx';
import styles from './layout.module.css';
import { Rum } from './rum.client.tsx';
import { SystemProvider } from './system.client.tsx';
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
  const messages = browserMessagesOf(messagesOf(locale));
  const app = await getTranslations('app');
  const language = await getTranslations('language');
  const languages = { en: language('en'), es: language('es') };
  const cv = await readCv();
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
          <SystemProvider first={cv.projects.items[0]?.id ?? ''}>
            <AppShell
              skipLinkLabel={app('skipToContent')}
              topBar={
                <CvTopBar
                  name={cv.name}
                  photo={config.PHOTO_FILE === undefined ? undefined : '/photo'}
                  nav={cv.nav}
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
          </SystemProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
