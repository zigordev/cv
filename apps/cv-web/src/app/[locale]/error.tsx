'use client';

import { Button, PageHeader } from '@zigordev/ui';
import { useTranslations } from 'next-intl';
import styles from './layout.module.css';

export default function Failure({ reset }: { readonly reset: () => void }) {
  const t = useTranslations('failure');
  return (
    <div className={styles.narrow}>
      <PageHeader title={t('title')} description={t('text')} />
      <div className={styles.actions}>
        <Button variant="outline" tone="neutral" onClick={reset}>
          {t('retry')}
        </Button>
      </div>
    </div>
  );
}
