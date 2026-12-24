import type { CompanyName } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';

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
  readonly company: CompanyName;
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
    readonly menu: string;
    readonly close: string;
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

export const profiles: readonly Profile[] = [
  { company: 'github', label: 'GitHub', href: 'https://github.com/zigordev' },
  {
    company: 'linkedin',
    label: 'LinkedIn',
    href: 'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
  },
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
      menu: t('nav.menu'),
      close: t('nav.close'),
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
          id: 'toolkit',
          kind: t('projects.toolkit.kind'),
          title: t('projects.toolkit.title'),
          status: t('projects.toolkit.status'),
          live: true,
          description: t('projects.toolkit.description'),
          stack: 'TypeScript · Node.js · pnpm · Vitest · Expo · GitHub Actions · npm',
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
          live: true,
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
