import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { type Cv, type Job, type Project, readCv } from './cv.ts';
import { layerFor } from './layers.ts';
import styles from './page.module.css';
import { pageMetadata } from './page-metadata.ts';
import { PageTitle } from './page-title.tsx';
import { type ProjectLayer, ProjectLayers } from './project-layers.client.tsx';
import { Section } from './section.tsx';
import { stackLine } from './stack-line.ts';
import { Cited, Front } from './system.client.tsx';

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

function toldLayerFor(project: Project): ProjectLayer {
  const { status, live, description, stack } = project;
  return { ...layerFor(project), status, live, description, stack: stackLine(stack) };
}

function ShortList({ title, jobs }: { readonly title: string; readonly jobs: readonly Job[] }) {
  return (
    <nav className={styles.short} aria-labelledby="jobs">
      <p id="jobs" className={styles.label}>
        {title}
      </p>
      <ul>
        {jobs.map((job) => (
          <li key={job.id}>
            <a href={`#experience-${job.id}`}>
              <span className={styles.org}>{job.org}</span>{' '}
              <span className={styles.role}>{job.role}</span>{' '}
              <span className={styles.dates}>{job.dates}</span>
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function JobEntry({ job }: { readonly job: Job }) {
  const id = `experience-${job.id}`;
  return (
    <article id={id} tabIndex={-1} className={styles.job}>
      <header>
        <h3>
          <Cited part={id} className={styles.cited}>
            {job.org}
          </Cited>
        </h3>
        <p>{job.role}</p>
        <p className={styles.dates}>{job.dates}</p>
      </header>
      <div>
        {job.work.map(({ summary, points }) => (
          <div key={summary} className={styles.work}>
            <p>{summary}</p>
            {points.length > 0 ? (
              <ul>
                {points.map((point) => (
                  <li key={point}>{point}</li>
                ))}
              </ul>
            ) : null}
          </div>
        ))}
        <p className={styles.stack}>{stackLine(job.stack)}</p>
      </div>
    </article>
  );
}

export default async function Home() {
  const cv = await readCv();
  const t = await getTranslations('projectPage');
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: jsonLdOf(profileOf(cv)),
        }}
      />
      <Front className={styles.front}>
        <div className={styles.first}>
          <PageTitle title={cv.name} label={cv.hero.label}>
            <p className={styles.motto}>{cv.hero.title}</p>
          </PageTitle>
          <ShortList title={cv.experience.title} jobs={cv.experience.jobs} />
          <ProjectLayers
            title={cv.projects.title}
            lede={cv.projects.lede}
            how={t('how')}
            layers={cv.projects.items.map(toldLayerFor)}
          />
        </div>
        <Section id="experience" title={cv.experience.title}>
          {cv.experience.jobs.map((job) => (
            <JobEntry key={job.id} job={job} />
          ))}
        </Section>
        <Section id="skills" title={cv.skills.title}>
          <div className={styles.four}>
            {cv.skills.groups.map((group) => (
              <div key={group.id} id={`skills-${group.id}`} tabIndex={-1}>
                <h3>
                  <Cited part={`skills-${group.id}`} className={styles.cited}>
                    {group.name}
                  </Cited>
                </h3>
                <p>{group.items.join(', ')}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section id="education" title={cv.education.title}>
          <div className={styles.studies}>
            {cv.education.studies.map((study) => (
              <div key={study.id} id={`education-${study.id}`} tabIndex={-1}>
                <h3>
                  <Cited part={`education-${study.id}`} className={styles.cited}>
                    {study.degree}
                  </Cited>
                </h3>
                <p>{study.school}</p>
                <p className={styles.dates}>{study.dates}</p>
              </div>
            ))}
          </div>
        </Section>
        <Section id="languages" title={cv.languages.title}>
          <div className={styles.three}>
            {cv.languages.spoken.map((spoken) => (
              <div key={spoken.id}>
                <h3>{spoken.name}</h3>
                <p>{spoken.level}</p>
              </div>
            ))}
          </div>
        </Section>
      </Front>
    </>
  );
}
