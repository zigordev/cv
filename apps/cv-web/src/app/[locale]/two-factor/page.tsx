import { PageHeader } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { TwoFactorForm } from './two-factor-form.client.tsx';

export default async function TwoFactor() {
  const t = await getTranslations('twoFactor');
  return (
    <>
      <PageHeader title={t('title')} />
      <TwoFactorForm />
    </>
  );
}
