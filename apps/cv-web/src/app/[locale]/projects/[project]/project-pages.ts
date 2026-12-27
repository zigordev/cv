import type { FlowMapFlow, FlowMapProps, FlowMapStep, IconName } from '@zigordev/ui';
import { getTranslations } from 'next-intl/server';
import { type Project, readCv } from '../../cv.ts';
import { designSystemTexts } from './design-system.ts';
import { notificationsTexts } from './notifications.ts';
import { platformTexts } from './platform.ts';
import { thisCvTexts } from './this-cv.ts';
import { toolkitTexts } from './toolkit.ts';

export const projectPageIds = [
  'platform',
  'toolkit',
  'notifications',
  'design-system',
  'cv',
] as const;

export type ProjectPageId = (typeof projectPageIds)[number];

export interface Figure {
  readonly label: string;
  readonly value: string;
}

export interface CodeLink {
  readonly href: string;
  readonly label: string;
}

export interface Choice {
  readonly id: string;
  readonly icon: IconName;
  readonly name: string;
  readonly does: string;
  readonly why: string;
}

export interface ProjectStep extends FlowMapStep {
  readonly text: string;
}

export interface ProjectFlow extends FlowMapFlow {
  readonly text: string;
  readonly steps: readonly ProjectStep[];
  readonly note?: { readonly icon: IconName; readonly text: string };
}

export interface ProjectMap extends Pick<FlowMapProps, 'pieces' | 'places' | 'wide' | 'narrow'> {
  readonly flows: readonly [ProjectFlow, ...ProjectFlow[]];
}

export interface ProjectPageTexts {
  readonly role: string;
  readonly when: string;
  readonly figures: readonly Figure[];
  readonly map: ProjectMap;
  readonly choices: readonly Choice[];
}

export interface ProjectPage extends ProjectPageTexts {
  readonly project: Project;
  readonly code: readonly CodeLink[];
  readonly projectsTitle: string;
}

export type ProjectPageTranslator = Awaited<ReturnType<typeof getTranslations<'projectPage'>>>;

function repo(name: string): CodeLink {
  return { href: `https://github.com/zigordev/${name}`, label: `github.com/zigordev/${name}` };
}

export const codeOf: Readonly<Record<ProjectPageId, readonly CodeLink[]>> = {
  platform: [repo('platform')],
  toolkit: [repo('toolkit')],
  notifications: [repo('notifications')],
  'design-system': [repo('toolkit')],
  cv: [repo('cv')],
};

const textsOf: Readonly<Record<ProjectPageId, (t: ProjectPageTranslator) => ProjectPageTexts>> = {
  platform: platformTexts,
  toolkit: toolkitTexts,
  notifications: notificationsTexts,
  'design-system': designSystemTexts,
  cv: thisCvTexts,
};

export function projectPageTextsOf(id: ProjectPageId, t: ProjectPageTranslator): ProjectPageTexts {
  return textsOf[id](t);
}

export function isProjectPageId(value: string): value is ProjectPageId {
  return (projectPageIds as readonly string[]).includes(value);
}

export type ProjectWithPage = Project & { readonly id: ProjectPageId };

export function hasProjectPage(project: Project): project is ProjectWithPage {
  return isProjectPageId(project.id);
}

export function projectWithPage(
  id: string,
  projects: readonly Project[]
): ProjectWithPage | undefined {
  return projects.filter(hasProjectPage).find((project) => project.id === id);
}

export async function readProjectPage(id: string): Promise<ProjectPage | undefined> {
  const cv = await readCv();
  const project = projectWithPage(id, cv.projects.items);
  if (project === undefined) {
    return undefined;
  }
  return {
    ...projectPageTextsOf(project.id, await getTranslations('projectPage')),
    project,
    code: codeOf[project.id],
    projectsTitle: cv.projects.title,
  };
}
