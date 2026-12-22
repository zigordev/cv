import { LinkButton, PageHeader } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { getGreeting } from '../../lib/api.ts';
import { getConfig } from '../../lib/config.ts';
import { Link } from '../../lib/link.ts';
import { getLogger } from '../../lib/logger.ts';
import styles from './layout.module.css';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const t = await getTranslations('home');
  const greeting = await getGreeting({ url: getConfig().API_URL, logger: getLogger() });
  return (
    <>
      <PageHeader title={t('title')} />
      <p>{greeting ?? t('apiDown')}</p>
      <div className={styles.actions}>
        <LinkButton render={<Link href="/notes" />}>{t('notes')}</LinkButton>
        <LinkButton render={<Link href="/account" />} variant="outline" tone="neutral">
          {t('account')}
        </LinkButton>
      </div>
    </>
  );
}
