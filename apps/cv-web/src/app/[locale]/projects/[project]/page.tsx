import {
  Breadcrumbs,
  Icon,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeaderCell,
  TableRow,
} from '@zigordev/ui';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { getTranslations } from 'next-intl/server';
import { Fragment, type ReactNode } from 'react';
import { OpenLayer } from '../../../../drawings/open-layer.client.tsx';
import { Link } from '../../../../lib/link.ts';
import { NewTabLink } from '../../new-tab-link.tsx';
import { pageMetadata } from '../../page-metadata.ts';
import { PageTitle } from '../../page-title.tsx';
import { ProjectStatus } from '../../project-status.tsx';
import { Section } from '../../section.tsx';
import { stackLine } from '../../stack-line.ts';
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
  const { project: id } = await params;
  const page = await readProjectPage(id);
  if (page === undefined) {
    notFound();
  }
  const t = await getTranslations('projectPage');
  const app = await getTranslations('app');
  const { project } = page;
  return (
    <div className={styles.page}>
      <OpenLayer
        label={t('show')}
        pieces={page.map.pieces}
        places={page.map.places}
        rows={page.map.rows}
        flows={page.map.flows}
      >
        <Breadcrumbs
          className={styles.crumbs}
          label={t('breadcrumbs')}
          links={[{ href: `/#projects-${project.id}`, label: page.projectsTitle }]}
          renderLink={({ href }) => <Link href={href} />}
          current={project.title}
        />
        <PageTitle
          title={project.title}
          label={
            <>
              {project.kind} <ProjectStatus live={project.live}>{project.status}</ProjectStatus>
            </>
          }
        >
          <p className={styles.text}>{project.description}</p>
        </PageTitle>
      </OpenLayer>
      <Section
        title={t('choices')}
        end={
          <dl className={styles.facts}>
            <div>
              <dt>{t('stack')}</dt>
              <dd>{stackLine(project.stack)}</dd>
            </div>
            <div>
              <dt>{t('code')}</dt>
              {page.code.map((link) => (
                <dd key={link.href}>
                  <NewTabLink href={link.href} note={app('newTab')}>
                    {breakingAfterSlashes(link.label.slice(0, link.label.lastIndexOf('/') + 1))}
                    <span className={styles.last}>
                      {link.label.slice(link.label.lastIndexOf('/') + 1)}
                      <Icon name="arrow-up-right" />
                    </span>
                  </NewTabLink>
                </dd>
              ))}
            </div>
          </dl>
        }
      >
        <Table className={styles.pieces} caption={t('choices')} layout="stack">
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
                <TableCell rowHeader>{choice.name}</TableCell>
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
      </Section>
    </div>
  );
}
