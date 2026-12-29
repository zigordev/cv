import {
  Card,
  EntryItem,
  EntryList,
  Hero,
  IconTile,
  PageSection,
  Pill,
  Timeline,
  TimelineItem,
} from '@zigordev/ui';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { isAskOn } from '../../lib/flags.ts';
import { Link } from '../../lib/link.ts';
import { type Cv, readCv } from './cv.ts';
import styles from './page.module.css';
import { pageMetadata } from './page-metadata.ts';
import { ProductLogo } from './product-logo.tsx';
import { hasProjectPage } from './projects/[project]/project-pages.ts';
import { stackLine } from './stack-line.ts';

export function profileOf(cv: Cv) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: cv.name,
      jobTitle: cv.jobTitle,
      description: cv.hero.label,
      sameAs: cv.contact.profiles.map((profile) => profile.href),
    },
  };
}

export function jsonLdOf(data: unknown): string {
  return JSON.stringify(data).replaceAll('<', '\\u003c');
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('app');
  return pageMetadata({
    path: '/',
    title: t('title'),
    description: t('description'),
    type: 'profile',
  });
}

interface SectionProps {
  readonly id: string;
  readonly title: string;
  readonly children: ReactNode;
}

function Section({ id, title, children }: SectionProps) {
  return (
    <PageSection
      id={id}
      tabIndex={-1}
      className={styles.section}
      layout="aside"
      variant="label"
      title={title}
    >
      {children}
    </PageSection>
  );
}

export default async function Home() {
  const cv = await readCv();
  const askable = await isAskOn();
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdOf(profileOf(cv)),
        }}
      />
      <Hero
        className={styles.hero}
        align="center"
        label={
          askable ? (
            <>
              <span className={styles.name}>{cv.name}</span> {cv.hero.label}
            </>
          ) : (
            cv.hero.label
          )
        }
        title={cv.hero.title}
      />
      <Section id="experience" title={cv.experience.title}>
        <Timeline variant="rows">
          {cv.experience.jobs.map((job) => (
            <TimelineItem
              key={job.id}
              id={`experience-${job.id}`}
              tabIndex={-1}
              dates={job.dates}
              title={
                <>
                  {job.role} <span className={styles.org}>· {job.org}</span>
                </>
              }
            >
              {job.work.map(({ summary, points }) => (
                <div key={summary} className={styles.work}>
                  <p className={styles.summary}>{summary}</p>
                  {points.length > 0 ? (
                    <ul className={styles.points}>
                      {points.map((point) => (
                        <li key={point}>{point}</li>
                      ))}
                    </ul>
                  ) : null}
                </div>
              ))}
              <p className={styles.stack}>{stackLine(job.stack)}</p>
            </TimelineItem>
          ))}
        </Timeline>
      </Section>
      <Section id="projects" title={cv.projects.title}>
        <p className={styles.intro}>{cv.projects.lede}</p>
        <EntryList>
          {cv.projects.items.map((project) => (
            <EntryItem
              key={project.id}
              id={`projects-${project.id}`}
              tabIndex={-1}
              lead={
                'logo' in project.mark ? (
                  <ProductLogo name={project.mark.logo} />
                ) : (
                  <IconTile name={project.mark.icon} />
                )
              }
              title={
                hasProjectPage(project) ? (
                  <Link href={`/projects/${project.id}`}>{project.title}</Link>
                ) : (
                  project.title
                )
              }
              end={<Pill tone={project.live ? 'success' : 'info'}>{project.status}</Pill>}
            >
              <p>{project.description}</p>
              <p className={styles.stack}>{stackLine(project.stack)}</p>
            </EntryItem>
          ))}
        </EntryList>
      </Section>
      <Section id="skills" title={cv.skills.title}>
        <div className={styles.skills}>
          {cv.skills.groups.map((group) => (
            <div key={group.id} id={`skills-${group.id}`} tabIndex={-1} className={styles.skill}>
              <h3>{group.name}</h3>
              <ul className={styles.tags}>
                {group.items.map((item) => (
                  <li key={item}>
                    <Pill tone="neutral">{item}</Pill>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
      <Section id="education" title={cv.education.title}>
        <Timeline variant="rows">
          {cv.education.studies.map((study) => (
            <TimelineItem
              key={study.id}
              id={`education-${study.id}`}
              tabIndex={-1}
              dates={study.dates}
              title={study.degree}
              place={study.school}
            />
          ))}
        </Timeline>
      </Section>
      <Section id="languages" title={cv.languages.title}>
        <ul className={styles.spoken}>
          {cv.languages.spoken.map((spoken) => (
            <li key={spoken.id}>
              <Card
                title={
                  <>
                    {spoken.name} <span className={styles.level}>{spoken.level}</span>
                  </>
                }
              />
            </li>
          ))}
        </ul>
      </Section>
    </>
  );
}
