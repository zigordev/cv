import type { CompanyName, IconName } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import type { ProductName } from './product-logo.tsx';

export interface Work {
  readonly summary: string;
  readonly points: readonly string[];
}

export interface Job {
  readonly id: string;
  readonly role: string;
  readonly org: string;
  readonly dates: string;
  readonly work: readonly Work[];
  readonly stack: string;
}

export interface Project {
  readonly id: string;
  readonly kind: string;
  readonly title: string;
  readonly status: string;
  readonly live: boolean;
  readonly description: string;
  readonly stack: string;
  readonly mark: { readonly icon: IconName } | { readonly logo: ProductName };
}

export interface SkillGroup {
  readonly id: string;
  readonly name: string;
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
  readonly nav: { readonly menu: string; readonly close: string };
  readonly hero: { readonly label: string; readonly title: string };
  readonly experience: { readonly title: string; readonly jobs: readonly Job[] };
  readonly projects: {
    readonly title: string;
    readonly lede: string;
    readonly items: readonly Project[];
  };
  readonly skills: { readonly title: string; readonly groups: readonly SkillGroup[] };
  readonly education: { readonly title: string; readonly studies: readonly Study[] };
  readonly languages: { readonly title: string; readonly spoken: readonly Spoken[] };
  readonly contact: { readonly title: string; readonly profiles: readonly Profile[] };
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
    nav: { menu: t('nav.menu'), close: t('nav.close') },
    hero: { label: t('hero.label'), title: t('hero.title') },
    experience: {
      title: t('experience.title'),
      jobs: [
        {
          id: 'dehn',
          role: t('experience.dehn.role'),
          org: 'DEHN',
          dates: t('experience.dehn.dates'),
          work: [
            {
              summary: t('experience.dehn.dehnRisk.summary'),
              points: [t('experience.dehn.dehnRisk.point1')],
            },
            { summary: t('experience.dehn.dehnProject.summary'), points: [] },
            { summary: t('experience.dehn.dehnPlanViewer.summary'), points: [] },
          ],
          stack: 'TypeScript · NestJS · Vue · Java · Spring · Angular · AWS · Docker',
        },
        {
          id: 'wise',
          role: t('experience.wise.role'),
          org: 'Wise Security Global',
          dates: t('experience.wise.dates'),
          work: [{ summary: t('experience.wise.summary'), points: [t('experience.wise.point1')] }],
          stack: 'Java · Ethereum · Docker · JMeter',
        },
        {
          id: 'ntt-data',
          role: t('experience.nttData.role'),
          org: 'NTT DATA',
          dates: t('experience.nttData.dates'),
          work: [{ summary: t('experience.nttData.summary'), points: [] }],
          stack: 'Java · Spring · Polymer',
        },
        {
          id: 'entelgy',
          role: t('experience.entelgy.role'),
          org: 'Entelgy',
          dates: t('experience.entelgy.dates'),
          work: [{ summary: t('experience.entelgy.summary'), points: [] }],
          stack: 'Java · Spring',
        },
        {
          id: 'dominion',
          role: t('experience.dominion.role'),
          org: 'Dominion',
          dates: t('experience.dominion.dates'),
          work: [
            {
              summary: t('experience.dominion.summary'),
              points: [
                t('experience.dominion.point1'),
                t('experience.dominion.point2'),
                t('experience.dominion.point3'),
              ],
            },
          ],
          stack: 'Java · Spring Boot · React',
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
          mark: { icon: 'server' },
        },
        {
          id: 'toolkit',
          kind: t('projects.toolkit.kind'),
          title: t('projects.toolkit.title'),
          status: t('projects.toolkit.status'),
          live: true,
          description: t('projects.toolkit.description'),
          stack: 'TypeScript · Node.js · pnpm · Vitest · Expo · GitHub Actions · npm',
          mark: { icon: 'toolbox' },
        },
        {
          id: 'notifications',
          kind: t('projects.notifications.kind'),
          title: t('projects.notifications.title'),
          status: t('projects.notifications.status'),
          live: true,
          description: t('projects.notifications.description'),
          stack: 'Fastify · Kafka · PostgreSQL · pg-boss · Amazon SES · Firebase Cloud Messaging',
          mark: { icon: 'bell' },
        },
        {
          id: 'design-system',
          kind: t('projects.designSystem.kind'),
          title: t('projects.designSystem.title'),
          status: t('projects.designSystem.status'),
          live: true,
          description: t('projects.designSystem.description'),
          stack: 'React · Base UI · Terrazzo · Storybook · Playwright',
          mark: { icon: 'palette' },
        },
        {
          id: 'cv',
          kind: t('projects.cv.kind'),
          title: t('projects.cv.title'),
          status: t('projects.cv.status'),
          live: true,
          description: t('projects.cv.description'),
          stack: 'Next.js · Fastify · PostgreSQL · Kafka',
          mark: { logo: 'cv' },
        },
        {
          id: 'gpool',
          kind: t('projects.gpool.kind'),
          title: t('projects.gpool.title'),
          status: t('projects.gpool.status'),
          live: false,
          description: t('projects.gpool.description'),
          stack: 'Next.js · Fastify · PostgreSQL · Kafka',
          mark: { logo: 'gpool' },
        },
        {
          id: 'trading-bot',
          kind: t('projects.tradingBot.kind'),
          title: t('projects.tradingBot.title'),
          status: t('projects.tradingBot.status'),
          live: false,
          description: t('projects.tradingBot.description'),
          stack: 'Rust · Next.js · Fastify · PostgreSQL · DuckDB',
          mark: { logo: 'trading-bot' },
        },
      ],
    },
    skills: {
      title: t('skills.title'),
      groups: [
        {
          id: 'languages',
          name: t('skills.languages.name'),
          items: itemsOf(t('skills.languages.items')),
        },
        {
          id: 'frameworks',
          name: t('skills.frameworks.name'),
          items: itemsOf(t('skills.frameworks.items')),
        },
        {
          id: 'databases',
          name: t('skills.databases.name'),
          items: itemsOf(t('skills.databases.items')),
        },
        {
          id: 'platform',
          name: t('skills.platform.name'),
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
    contact: { title: t('contact.title'), profiles },
  };
}
