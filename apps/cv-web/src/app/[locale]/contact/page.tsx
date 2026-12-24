import { PageHeader } from '@zigordev/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import styles from '../layout.module.css';
import { pageMetadata } from '../page-metadata.ts';
import { ContactForm } from './contact-form.client.tsx';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('contact');
  return pageMetadata({
    path: '/contact',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

export default async function ContactPage() {
  const cv = await getTranslations('cv');
  return (
    <div className={styles.narrow}>
      <PageHeader title={cv('contact.title')} />
      <ContactForm />
    </div>
  );
}
