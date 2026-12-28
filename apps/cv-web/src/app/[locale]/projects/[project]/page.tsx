import {
  Breadcrumbs,
  DescriptionItem,
  DescriptionList,
  FlowMap,
  Icon,
  IconTile,
  PageHeader,
  PageSection,
  Pill,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
  Tile,
  Tiles,
} from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { homeOf, isLocale } from '../../../../i18n/locales.ts';
import { NewTabLink } from '../../new-tab-link.tsx';
import { pageMetadata } from '../../page-metadata.ts';
import styles from './project-page.module.css';
import { readProjectPage } from './project-pages.ts';

export interface ProjectPageProps {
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

export async function generateMetadata({ params }: ProjectPageProps): Promise<Metadata> {
  const { project } = await params;
  const page = await readProjectPage(project);
  if (page === undefined) {
    notFound();
  }
  const t = await getTranslations('projectPage');
  return pageMetadata({
    path: `/projects/${page.project.id}`,
    title: t('metaTitle', { title: page.project.title }),
    description: page.project.description,
  });
}

export default async function ProjectPage({ params }: ProjectPageProps) {
  const { locale, project: id } = await params;
  const page = await readProjectPage(id);
  if (page === undefined || !isLocale(locale)) {
    notFound();
  }
  const t = await getTranslations('projectPage');
  const app = await getTranslations('app');
  const { project } = page;
  return (
    <div className={styles.page}>
      <PageHeader
        breadcrumbs={
          <Breadcrumbs
            label={t('breadcrumbs')}
            links={[{ href: `${homeOf(locale)}#projects`, label: page.projectsTitle }]}
            current={project.title}
          />
        }
        label={project.kind}
        title={project.title}
        status={<Pill tone={project.live ? 'success' : 'info'}>{project.status}</Pill>}
        description={project.description}
        size="lg"
      />
      <DescriptionList layout="columns">
        <DescriptionItem label={t('role')} value={page.role} />
        <DescriptionItem label={t('when')} value={page.when} />
        <DescriptionItem label={t('stack')} value={project.stack.replaceAll(' ·', '\u00a0·')} />
        <DescriptionItem
          label={t('code')}
          value={
            <span className={styles.links}>
              {page.code.map((link) => (
                <NewTabLink key={link.href} href={link.href} note={app('newTab')}>
                  {breakingAfterSlashes(link.label.slice(0, link.label.lastIndexOf('/') + 1))}
                  <span className={styles.last}>
                    {link.label.slice(link.label.lastIndexOf('/') + 1)}
                    <Icon name="arrow-up-right" />
                  </span>
                </NewTabLink>
              ))}
            </span>
          }
        />
      </DescriptionList>
      <Tiles>
        {page.figures.map((figure) => (
          <Tile key={figure.label} label={figure.label} value={figure.value} />
        ))}
      </Tiles>
      <PageSection className={styles.part} size="lg" title={t('how')}>
        <FlowMap label={t('show')} {...page.map} />
      </PageSection>
      <PageSection className={styles.part} size="lg" title={t('choices')}>
        <Table caption={t('choices')} layout="stack">
          <TableHead>
            <TableRow>
              <TableHeaderCell>{t('piece')}</TableHeaderCell>
              <TableHeaderCell>{t('does')}</TableHeaderCell>
              <TableHeaderCell>{t('why')}</TableHeaderCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {page.choices.map((choice) => (
              <TableRow key={choice.id}>
                <TableCell rowHeader>
                  <span className={styles.piece}>
                    <IconTile name={choice.icon} />
                    {choice.name}
                  </span>
                </TableCell>
                <TableCell prose label={t('does')}>
                  {choice.does}
                </TableCell>
                <TableCell prose label={t('why')}>
                  {choice.why}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </PageSection>
    </div>
  );
}
