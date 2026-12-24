import {
  Breadcrumbs,
  Card,
  DescriptionItem,
  DescriptionList,
  Icon,
  PageHeader,
  Pill,
  Prose,
  Tile,
  Tiles,
} from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { homeOf, isLocale } from '../../../../i18n/locales.ts';
import { Link } from '../../../../lib/link.ts';
import styles from '../../layout.module.css';
import { NewTabLink } from '../../new-tab-link.tsx';
import { pageMetadata } from '../../page-metadata.ts';
import { readCaseStudy } from './case-studies.ts';
import study from './case-study.module.css';

export interface CaseStudyPageProps {
  readonly params: Promise<{ readonly locale: string; readonly project: string }>;
}

function breakingAfterSlashes(address: string): ReactNode {
  const parts = address.split('/');
  return parts.map((part, index) => (
    <Fragment key={parts.slice(0, index + 1).join('/')}>
      {index > 0 && (
        <>
          /<wbr />
        </>
      )}
      {part}
    </Fragment>
  ));
}

export async function generateMetadata({ params }: CaseStudyPageProps): Promise<Metadata> {
  const { project } = await params;
  const caseStudy = await readCaseStudy(project);
  if (caseStudy === undefined) {
    notFound();
  }
  const t = await getTranslations('caseStudy');
  return pageMetadata({
    path: `/projects/${caseStudy.project.id}`,
    title: t('metaTitle', { title: caseStudy.project.title }),
    description: caseStudy.project.description,
  });
}

export default async function CaseStudyPage({ params }: CaseStudyPageProps) {
  const { locale, project: id } = await params;
  const caseStudy = await readCaseStudy(id);
  if (caseStudy === undefined || !isLocale(locale)) {
    notFound();
  }
  const t = await getTranslations('caseStudy');
  const app = await getTranslations('app');
  const { project, next } = caseStudy;
  return (
    <div className={styles.narrow}>
      <PageHeader
        breadcrumbs={
          <Breadcrumbs
            label={t('breadcrumbs')}
            links={[{ href: `${homeOf(locale)}#projects`, label: caseStudy.projectsTitle }]}
            current={project.title}
          />
        }
        label={t('label', { kind: project.kind })}
        title={project.title}
        status={<Pill tone={project.live ? 'success' : 'info'}>{project.status}</Pill>}
        description={project.description}
        size="lg"
      />
      <DescriptionList layout="columns">
        <DescriptionItem label={t('role')} value={caseStudy.role} />
        <DescriptionItem label={t('when')} value={caseStudy.when} />
        <DescriptionItem label={t('stack')} value={project.stack} />
        <DescriptionItem
          label={t('code')}
          value={
            <span className={study.links}>
              {caseStudy.code.map((link) => (
                <NewTabLink key={link.href} href={link.href} note={app('newTab')}>
                  {breakingAfterSlashes(link.label)}
                  <Icon name="arrow-up-right" />
                </NewTabLink>
              ))}
            </span>
          }
        />
      </DescriptionList>
      <Tiles>
        {caseStudy.figures.map((figure) => (
          <Tile key={figure.label} label={figure.label} value={figure.value} />
        ))}
      </Tiles>
      <Prose>
        <h2>{t('problem')}</h2>
        <p>{caseStudy.problem}</p>
        <h2>{t('did')}</h2>
        <ul>
          {caseStudy.did.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
        <h2>{t('how')}</h2>
        <p>{caseStudy.how}</p>
        <h2>{t('outcome')}</h2>
        <p>{caseStudy.outcome}</p>
      </Prose>
      <Card
        label={t('next')}
        title={<Link href={`/projects/${next.id}`}>{next.title}</Link>}
        end={<Icon name="arrow-right" />}
      />
    </div>
  );
}
