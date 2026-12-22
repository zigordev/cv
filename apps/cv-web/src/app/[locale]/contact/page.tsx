import { Card, Icon, PageHeader } from '@zigordev/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { profiles } from '../cv.ts';
import styles from '../layout.module.css';
import { pageMetadata } from '../page-metadata.ts';
import contact from './contact.module.css';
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
  const t = await getTranslations('contact');
  const cv = await getTranslations('cv');
  return (
    <div className={styles.narrow}>
      <PageHeader title={cv('contact.title')} description={cv('contact.text')} />
      <ContactForm />
      <section className={contact.elsewhere} aria-labelledby="elsewhere">
        <h2 id="elsewhere">{t('elsewhere')}</h2>
        {profiles.map((profile) => (
          <Card
            key={profile.href}
            title={
              <h3>
                <a href={profile.href}>{profile.label}</a>
              </h3>
            }
            end={<Icon name="arrow-up-right" />}
          >
            {profile.href.replace(/^https:\/\//, '')}
          </Card>
        ))}
      </section>
    </div>
  );
}
