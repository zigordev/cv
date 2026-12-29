'use client';

import { Button } from '@zigordev/ui';
import { useTranslations } from 'next-intl';
import { SidePage } from './side-page.tsx';

export default function Failure({ reset }: { readonly reset: () => void }) {
  const t = useTranslations('failure');
  return (
    <SidePage
      title={t('title')}
      text={t('text')}
      action={
        <Button variant="outline" tone="neutral" onClick={reset}>
          {t('retry')}
        </Button>
      }
    />
  );
}
