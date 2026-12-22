import { LinkButton, PageHeader } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { Link } from '../../../lib/link.ts';
import styles from '../layout.module.css';
import { SignUpForm } from './sign-up-form.client.tsx';

export default async function SignUp() {
  const t = await getTranslations('signUp');
  return (
    <>
      <PageHeader title={t('title')} />
      <SignUpForm />
      <p className={styles.actions}>
        {t('haveAccount')}
        <LinkButton render={<Link href="/sign-in" />} variant="ghost" size="sm">
          {t('signIn')}
        </LinkButton>
      </p>
    </>
  );
}
