import { Prose } from '@zigordev/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { Link } from '../../../lib/link.ts';
import { pageMetadata } from '../page-metadata.ts';
import { SidePage } from '../side-page.tsx';
import { WayBack } from '../way-back.tsx';

export const authority = 'https://www.aepd.es';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('privacy');
  return pageMetadata({
    path: '/privacy',
    title: t('metaTitle'),
    description: t('metaDescription'),
  });
}

function toContact(chunks: ReactNode) {
  return <Link href="/contact">{chunks}</Link>;
}

function toAuthority(chunks: ReactNode) {
  return <a href={authority}>{chunks}</a>;
}

export default async function PrivacyPage() {
  const t = await getTranslations('privacy');
  const app = await getTranslations('app');
  const title = t('title');
  return (
    <SidePage
      title={title}
      crumbs={<WayBack label={app('breadcrumbs')} home={app('home')} current={title} />}
      text={t('lede')}
    >
      <Prose>
        <h2>{t('whoTitle')}</h2>
        <p>{t.rich('whoText', { link: toContact })}</p>
        <h2>{t('formTitle')}</h2>
        <p>{t('formData')}</p>
        <p>{t('formBasis')}</p>
        <p>{t('formRequired')}</p>
        <p>{t('formLimit')}</p>
        <h2 id="ask">{t('askTitle')}</h2>
        <p>{t('askData')}</p>
        <p>{t('askBasis')}</p>
        <p>{t('askAdvice')}</p>
        <p>{t('askLimit')}</p>
        <h2>{t('visitTitle')}</h2>
        <p>{t('visitCloudflare')}</p>
        <p>{t('visitMeasure')}</p>
        <p>{t('visitBasis')}</p>
        <h2>{t('processorsTitle')}</h2>
        <p>{t('processorsText')}</p>
        <ul>
          <li>{t('processorCloudflare')}</li>
          <li>{t('processorAws')}</li>
          <li>{t('processorGoogle')}</li>
          <li>{t('processorGrafana')}</li>
          <li>{t('processorAnthropic')}</li>
        </ul>
        <h2>{t('abroadTitle')}</h2>
        <p>{t('abroadText')}</p>
        <p>{t('abroadAnthropic')}</p>
        <h2>{t('keepTitle')}</h2>
        <ul>
          <li>{t('keepDatabase')}</li>
          <li>{t('keepQueue')}</li>
          <li>{t('keepSender')}</li>
          <li>{t('keepBackups')}</li>
          <li>{t('keepInbox')}</li>
          <li>{t('keepAddress')}</li>
          <li>{t('keepQuestion')}</li>
          <li>{t('keepAnthropic')}</li>
          <li>{t('keepAskAddress')}</li>
          <li>{t('keepMeasure')}</li>
        </ul>
        <h2>{t('rightsTitle')}</h2>
        <p>{t.rich('rightsText', { link: toContact })}</p>
        <p>
          <strong>{t('rightsObject')}</strong>
        </p>
        <p>{t.rich('rightsComplaint', { link: toAuthority })}</p>
        <h2>{t('noDecisionsTitle')}</h2>
        <p>{t('noDecisionsText')}</p>
        <p>{t('updated')}</p>
      </Prose>
    </SidePage>
  );
}
