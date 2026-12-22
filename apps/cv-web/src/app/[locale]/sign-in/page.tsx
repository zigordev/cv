import { LinkButton, PageHeader } from '@zigordev/ui';
import { getLocale, getTranslations } from 'next-intl/server';
import { redirect } from '../../../i18n/navigation.ts';
import { getNextAuth } from '../../../lib/auth.ts';
import { Link } from '../../../lib/link.ts';
import { localPath } from '../../../lib/paths.ts';
import styles from '../layout.module.css';
import { SignInForm } from './sign-in-form.client.tsx';

export const dynamic = 'force-dynamic';

interface SignInProps {
  readonly searchParams: Promise<{ readonly next?: string }>;
}

export default async function SignIn({ searchParams }: SignInProps) {
  const next = localPath((await searchParams).next);
  if ((await getNextAuth().getUser()) !== null) {
    redirect({ href: next, locale: await getLocale() });
  }
  const t = await getTranslations('signIn');
  return (
    <>
      <PageHeader title={t('title')} />
      <SignInForm next={next} />
      <p className={styles.actions}>
        {t('noAccount')}
        <LinkButton render={<Link href="/sign-up" />} variant="ghost" size="sm">
          {t('signUp')}
        </LinkButton>
      </p>
    </>
  );
}
