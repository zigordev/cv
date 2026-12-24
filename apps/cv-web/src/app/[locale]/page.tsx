import {
  Card,
  Hero,
  Icon,
  LinkButton,
  PageSection,
  Pill,
  Tile,
  Tiles,
  Timeline,
  TimelineItem,
} from '@zigordev/ui';
import type { Metadata } from 'next';
import { getLocale, getTranslations } from 'next-intl/server';
import type { ReactNode } from 'react';
import { isAskOn } from '../../lib/flags.ts';
import { Link } from '../../lib/link.ts';
import { pdfName, pdfPathOf } from '../../print/file.ts';
import { type Cv, readCv } from './cv.ts';
import { CvAsk } from './cv-ask.client.tsx';
import styles from './page.module.css';
import { pageMetadata } from './page-metadata.ts';

export function profileOf(cv: Cv) {
  return {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    mainEntity: {
      '@type': 'Person',
      name: cv.name,
      jobTitle: cv.jobTitle,
      description: cv.summary,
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
  const locale = await getLocale();
  const askable = await isAskOn();
  const pdf = pdfPathOf(locale);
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
        label={cv.hero.label}
        title={cv.hero.title}
        description={cv.hero.lede}
        search={
          askable ? (
            <div id="ask-bar">
              <CvAsk />
            </div>
          ) : undefined
        }
        actions={
          <>
            <LinkButton href={pdf} download={pdfName} startIcon={<Icon name="download" />}>
              {cv.download}
            </LinkButton>
            <LinkButton
              render={<Link href="/contact" />}
              variant="outline"
              tone="neutral"
              startIcon={<Icon name="mail" />}
            >
              {cv.send}
            </LinkButton>
          </>
        }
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
              place={job.place}
            >
              <p className={styles.summary}>{job.summary}</p>
              {job.points.length === 0 ? null : (
                <ul className={styles.points}>
                  {job.points.map((point) => (
                    <li key={point}>{point}</li>
                  ))}
                </ul>
              )}
            </TimelineItem>
          ))}
        </Timeline>
      </Section>
      <Section id="projects" title={cv.projects.title}>
        <p className={styles.intro}>{cv.projects.lede}</p>
        <ul className={styles.cards}>
          {cv.projects.items.map((project) => (
            <li key={project.id} id={`projects-${project.id}`} tabIndex={-1}>
              <Card
                label={project.kind}
                title={
                  <h3 className={styles.cardHeading}>
                    <Link href={`/projects/${project.id}`}>{project.title}</Link>
                  </h3>
                }
                end={<Pill tone={project.live ? 'success' : 'info'}>{project.status}</Pill>}
              >
                <p className={styles.cardText}>{project.description}</p>
                <p className={styles.stack}>{project.stack}</p>
              </Card>
            </li>
          ))}
        </ul>
      </Section>
      <Section id="skills" title={cv.skills.title}>
        <div className={styles.skills}>
          {cv.skills.groups.map((group) => (
            <div key={group.id} id={`skills-${group.id}`} tabIndex={-1} className={styles.skill}>
              <h3>{group.name}</h3>
              <p>{group.note}</p>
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
        <Tiles>
          {cv.languages.spoken.map((spoken) => (
            <Tile key={spoken.id} label={spoken.name} value={spoken.level} />
          ))}
        </Tiles>
      </Section>
      <Section id="contact" title={cv.contact.title}>
        <p className={styles.intro}>{cv.contact.text}</p>
        <div className={styles.actions}>
          <LinkButton render={<Link href="/contact" />} startIcon={<Icon name="mail" />}>
            {cv.send}
          </LinkButton>
          <LinkButton
            href={pdf}
            download={pdfName}
            variant="outline"
            tone="neutral"
            startIcon={<Icon name="download" />}
          >
            {cv.download}
          </LinkButton>
          {cv.contact.profiles.map((profile) => (
            <LinkButton
              key={profile.href}
              href={profile.href}
              variant="outline"
              tone="neutral"
              endIcon={<Icon name="arrow-up-right" />}
            >
              {profile.label}
            </LinkButton>
          ))}
        </div>
      </Section>
    </>
  );
}
