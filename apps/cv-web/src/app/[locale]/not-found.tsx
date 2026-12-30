import { LinkButton } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { Link } from '../../lib/link.ts';
import { SidePage } from './side-page.tsx';

export default async function NotFound() {
  const t = await getTranslations('notFound');
  return (
    <SidePage
      title={t('title')}
      text={t('text')}
      action={
        <LinkButton render={<Link href="/" />} variant="outline" tone="neutral">
          {t('home')}
        </LinkButton>
      }
    />
  );
}
