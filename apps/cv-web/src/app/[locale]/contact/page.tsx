import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { pageMetadata } from '../page-metadata.ts';
import { WayBack } from '../way-back.tsx';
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
  const app = await getTranslations('app');
  const title = cv('contact.title');
  return (
    <ContactForm
      title={title}
      crumbs={<WayBack label={app('breadcrumbs')} home={app('home')} current={title} />}
    />
  );
}
