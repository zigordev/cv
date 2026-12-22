import '@fontsource-variable/mona-sans/wdth.css';
import '@fontsource-variable/jetbrains-mono';
import '@zigordev/ui/ui.css';
import { AppShell, LinkButton, TopBar } from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { connection } from 'next/server';
import { NextIntlClientProvider } from 'next-intl';
import { getMessages, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { isLocale, timeZone } from '../../i18n/locales.ts';
import { environmentOf, getConfig } from '../../lib/config.ts';
import { Link } from '../../lib/link.ts';
import { Languages } from './language-selector.client.tsx';
import styles from './layout.module.css';
import { Rum } from './rum.client.tsx';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return { title: t('name') };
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
  const languages = { en: language('en'), es: language('es') };
  const config = getConfig();
  return (
    <html lang={locale} data-mode="system">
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
                  <LinkButton
                    render={<Link href="/" />}
                    variant="ghost"
                    tone="neutral"
                    aria-label={app('home')}
                  >
                    <img className={styles.logo} src="/icon.svg" alt="" width={24} height={24} />
                    {app('name')}
                  </LinkButton>
                }
                end={<Languages locale={locale} label={language('label')} names={languages} />}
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
