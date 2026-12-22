import { LinkButton, PageHeader } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { Link } from '../../lib/link.ts';
import styles from './layout.module.css';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <div className={styles.narrow}>
      <PageHeader title={t('title')} description={t('text')} />
      <div className={styles.actions}>
        <LinkButton render={<Link href="/" />} variant="outline" tone="neutral">
          {t('home')}
        </LinkButton>
      </div>
    </div>
  );
}
