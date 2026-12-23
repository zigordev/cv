import type { IconName } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { isAskOn } from '../../lib/flags.ts';

export interface Job {
  readonly id: string;
  readonly role: string;
  readonly org: string;
  readonly place: string;
  readonly dates: string;
  readonly summary: string;
  readonly points: readonly string[];
}

export interface Project {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly status: string;
  readonly live: boolean;
  readonly description: string;
  readonly stack: string;
}

export interface SkillGroup {
  readonly id: string;
  readonly name: string;
  readonly note: string;
  readonly items: readonly string[];
}

export interface Study {
  readonly id: string;
  readonly degree: string;
  readonly school: string;
  readonly dates: string;
}

export interface Spoken {
  readonly id: string;
  readonly name: string;
  readonly level: string;
}

export interface Profile {
  readonly label: string;
  readonly href: string;
}

export interface Cv {
  readonly name: string;
  readonly jobTitle: string;
  readonly download: string;
  readonly send: string;
  readonly nav: {
    readonly label: string;
    readonly experience: string;
    readonly projects: string;
    readonly skills: string;
    readonly contact: string;
  };
  readonly hero: { readonly label: string; readonly title: string; readonly lede: string };
  readonly summaryTitle: string;
  readonly summary: string;
  readonly experience: { readonly title: string; readonly jobs: readonly Job[] };
  readonly projects: {
    readonly title: string;
    readonly lede: string;
    readonly items: readonly Project[];
  };
  readonly skills: { readonly title: string; readonly groups: readonly SkillGroup[] };
  readonly education: { readonly title: string; readonly studies: readonly Study[] };
  readonly languages: { readonly title: string; readonly spoken: readonly Spoken[] };
  readonly contact: {
    readonly title: string;
    readonly text: string;
    readonly profiles: readonly Profile[];
  };
}

export type EntryKind = 'experience' | 'projects' | 'skills' | 'education';

export interface SearchEntry {
  readonly id: string;
  readonly kind: EntryKind;
  readonly label: string;
  readonly description: string;
  readonly words: string;
}

export interface SectionPlace {
  readonly id: string;
  readonly label: string;
  readonly icon: IconName;
}

export interface SearchTexts {
  readonly label: string;
  readonly placeholder: string;
  readonly shortPlaceholder: string;
  readonly button: string;
  readonly close: string;
  readonly empty: string;
  readonly goTo: string;
}

export interface SearchSetup {
  readonly home: string;
  readonly askable: boolean;
  readonly texts: SearchTexts;
  readonly entries: readonly SearchEntry[];
  readonly kinds: Readonly<Record<EntryKind, string>>;
  readonly places: readonly SectionPlace[];
}

export const profiles: readonly Profile[] = [
  { label: 'GitHub', href: 'https://github.com/zigordev' },
  { label: 'LinkedIn', href: 'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239' },
];

export function writtenOut(href: string): string {
  return decodeURI(href).replace(/^https:\/\/(?:www\.)?/, '');
}

export const site = 'https://cv.zigordev.com';

export type CvTranslator = Awaited<ReturnType<typeof getTranslations<'cv'>>>;

export function itemsOf(list: string): string[] {
  return list
    .split(',')
    .map((item) => item.trim())
    .filter((item) => item !== '');
}

export async function readCv(): Promise<Cv> {
  return cvOf(await getTranslations('cv'));
}

export function cvOf(t: CvTranslator): Cv {
  return {
    name: t('name'),
    jobTitle: 'Product engineer',
    download: t('download'),
    send: t('send'),
    nav: {
      label: t('nav.label'),
      experience: t('nav.experience'),
      projects: t('nav.projects'),
      skills: t('nav.skills'),
      contact: t('nav.contact'),
    },
    hero: { label: t('hero.label'), title: t('hero.title'), lede: t('hero.lede') },
    summaryTitle: t('summaryTitle'),
    summary: t('summary'),
    experience: {
      title: t('experience.title'),
      jobs: [
        {
          id: 'dehn',
          role: t('experience.dehn.role'),
          org: 'DEHN digital solutions GmbH',
          place: t('experience.dehn.place'),
          dates: t('experience.dehn.dates'),
          summary: t('experience.dehn.summary'),
          points: [
            t('experience.dehn.point1'),
            t('experience.dehn.point2'),
            t('experience.dehn.point3'),
          ],
        },
        {
          id: 'wise',
          role: t('experience.wise.role'),
          org: 'Wise Security Global',
          place: t('experience.wise.place'),
          dates: t('experience.wise.dates'),
          summary: t('experience.wise.summary'),
          points: [t('experience.wise.point1')],
        },
        {
          id: 'everis',
          role: t('experience.everis.role'),
          org: 'everis',
          place: t('experience.everis.place'),
          dates: t('experience.everis.dates'),
          summary: t('experience.everis.summary'),
          points: [],
        },
        {
          id: 'entelgy',
          role: t('experience.entelgy.role'),
          org: 'Entelgy',
          place: t('experience.entelgy.place'),
          dates: t('experience.entelgy.dates'),
          summary: t('experience.entelgy.summary'),
          points: [t('experience.entelgy.point1')],
        },
        {
          id: 'dominion',
          role: t('experience.dominion.role'),
          org: 'DOMINION GLOBAL',
          place: t('experience.dominion.place'),
          dates: t('experience.dominion.dates'),
          summary: t('experience.dominion.summary'),
          points: [t('experience.dominion.point1'), t('experience.dominion.point2')],
        },
      ],
    },
    projects: {
      title: t('projects.title'),
      lede: t('projects.lede'),
      items: [
        {
          id: 'platform',
          kind: t('projects.platform.kind'),
          title: t('projects.platform.title'),
          status: t('projects.platform.status'),
          live: true,
          description: t('projects.platform.description'),
          stack:
            'TypeScript · OpenTofu · AWS · Cloudflare · Grafana Cloud · Kafka · GitHub Actions',
        },
        {
          id: 'notifications',
          kind: t('projects.notifications.kind'),
          title: t('projects.notifications.title'),
          status: t('projects.notifications.status'),
          live: true,
          description: t('projects.notifications.description'),
          stack: 'Fastify · Kafka · PostgreSQL · pg-boss · Amazon SES · Firebase Cloud Messaging',
        },
        {
          id: 'design-system',
          kind: t('projects.designSystem.kind'),
          title: t('projects.designSystem.title'),
          status: t('projects.designSystem.status'),
          live: true,
          description: t('projects.designSystem.description'),
          stack: 'React · Base UI · Terrazzo · Storybook · Playwright',
        },
        {
          id: 'cv',
          kind: t('projects.cv.kind'),
          title: t('projects.cv.title'),
          status: t('projects.cv.status'),
          live: false,
          description: t('projects.cv.description'),
          stack: 'Next.js · Fastify · PostgreSQL · Kafka',
        },
      ],
    },
    skills: {
      title: t('skills.title'),
      groups: [
        {
          id: 'languages',
          name: t('skills.languages.name'),
          note: t('skills.languages.note'),
          items: itemsOf(t('skills.languages.items')),
        },
        {
          id: 'front-end',
          name: t('skills.frontEnd.name'),
          note: t('skills.frontEnd.note'),
          items: itemsOf(t('skills.frontEnd.items')),
        },
        {
          id: 'backend',
          name: t('skills.backend.name'),
          note: t('skills.backend.note'),
          items: itemsOf(t('skills.backend.items')),
        },
        {
          id: 'platform',
          name: t('skills.platform.name'),
          note: t('skills.platform.note'),
          items: itemsOf(t('skills.platform.items')),
        },
      ],
    },
    education: {
      title: t('education.title'),
      studies: [
        {
          id: 'mathematics',
          degree: t('education.mathematics.degree'),
          school: t('education.mathematics.school'),
          dates: t('education.mathematics.dates'),
        },
        {
          id: 'computer-science',
          degree: t('education.computerScience.degree'),
          school: t('education.computerScience.school'),
          dates: t('education.computerScience.dates'),
        },
      ],
    },
    languages: {
      title: t('languages.title'),
      spoken: [
        {
          id: 'spanish',
          name: t('languages.spanish.name'),
          level: t('languages.spanish.level'),
        },
        { id: 'basque', name: t('languages.basque.name'), level: t('languages.basque.level') },
        {
          id: 'english',
          name: t('languages.english.name'),
          level: t('languages.english.level'),
        },
      ],
    },
    contact: { title: t('contact.title'), text: t('contact.text'), profiles },
  };
}

export function searchEntriesOf(cv: Cv): SearchEntry[] {
  return [
    ...cv.experience.jobs.map((job) => ({
      id: `experience-${job.id}`,
      kind: 'experience' as const,
      label: `${job.role} · ${job.org}`,
      description: `${job.dates} · ${job.place}`,
      words: [job.role, job.org, job.place, job.summary, ...job.points].join(' '),
    })),
    ...cv.projects.items.map((project) => ({
      id: `projects-${project.id}`,
      kind: 'projects' as const,
      label: project.title,
      description: `${project.kind} · ${project.description}`,
      words: [project.kind, project.title, project.description, project.stack].join(' '),
    })),
    ...cv.skills.groups.map((group) => ({
      id: `skills-${group.id}`,
      kind: 'skills' as const,
      label: group.name,
      description: group.items.join(' · '),
      words: [group.name, group.note, ...group.items].join(' '),
    })),
    ...cv.education.studies.map((study) => ({
      id: `education-${study.id}`,
      kind: 'education' as const,
      label: study.degree,
      description: `${study.school} · ${study.dates}`,
      words: [study.degree, study.school].join(' '),
    })),
  ];
}

export async function readSearch(cv: Cv, home: string): Promise<SearchSetup> {
  const t = await getTranslations('search');
  const askable = await isAskOn();
  return {
    home,
    askable,
    texts: {
      label: t('label'),
      placeholder: askable ? t('ask.placeholder') : t('placeholder'),
      shortPlaceholder: askable ? t('ask.shortPlaceholder') : t('shortPlaceholder'),
      button: t('button'),
      close: t('close'),
      empty: askable ? t('ask.empty') : t('empty'),
      goTo: t('goTo'),
    },
    entries: searchEntriesOf(cv),
    kinds: {
      experience: cv.experience.title,
      projects: cv.projects.title,
      skills: cv.skills.title,
      education: cv.education.title,
    },
    places: [
      { id: 'experience', label: cv.nav.experience, icon: 'briefcase' },
      { id: 'projects', label: cv.nav.projects, icon: 'layers' },
      { id: 'skills', label: cv.nav.skills, icon: 'wrench' },
      { id: 'contact', label: cv.nav.contact, icon: 'mail' },
    ],
  };
}
