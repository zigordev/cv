import { PageHeader } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';

export default async function Home() {
  const t = await getTranslations('home');
  return <PageHeader title={t('title')} description={t('soon')} />;
}
