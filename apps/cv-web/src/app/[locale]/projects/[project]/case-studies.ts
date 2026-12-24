import { getTranslations } from 'next-intl/server';
import { type Project, readCv } from '../../cv.ts';

export const caseStudyIds = [
  'platform',
  'toolkit',
  'notifications',
  'design-system',
  'cv',
] as const;

export type CaseStudyId = (typeof caseStudyIds)[number];

export interface Figure {
  readonly label: string;
  readonly value: string;
}

export interface CodeLink {
  readonly href: string;
  readonly label: string;
}

export interface CaseStudyTexts {
  readonly role: string;
  readonly when: string;
  readonly figures: readonly Figure[];
  readonly problem: string;
  readonly did: readonly string[];
  readonly how: string;
  readonly outcome: string;
}

export interface CaseStudy extends CaseStudyTexts {
  readonly project: Project;
  readonly code: readonly CodeLink[];
  readonly next: Project;
  readonly projectsTitle: string;
}

export type CaseStudyTranslator = Awaited<ReturnType<typeof getTranslations<'caseStudy'>>>;

function repo(name: string): CodeLink {
  return { href: `https://github.com/zigordev/${name}`, label: `github.com/zigordev/${name}` };
}

export const codeOf: Readonly<Record<CaseStudyId, readonly CodeLink[]>> = {
  platform: [repo('platform')],
  toolkit: [repo('toolkit')],
  notifications: [repo('notifications')],
  'design-system': [repo('toolkit')],
  cv: [repo('cv')],
};

export function isCaseStudyId(value: string): value is CaseStudyId {
  return (caseStudyIds as readonly string[]).includes(value);
}

export type CaseStudyProject = Project & { readonly id: CaseStudyId };

export function hasCaseStudy(project: Project): project is CaseStudyProject {
  return isCaseStudyId(project.id);
}

export function caseStudyTextsOf(t: CaseStudyTranslator): Record<CaseStudyId, CaseStudyTexts> {
  return {
    platform: {
      role: t('platform.role'),
      when: t('platform.when'),
      figures: [
        { label: t('platform.figure1.label'), value: t('platform.figure1.value') },
        { label: t('platform.figure2.label'), value: t('platform.figure2.value') },
        { label: t('platform.figure3.label'), value: t('platform.figure3.value') },
      ],
      problem: t('platform.problem'),
      did: [t('platform.did1'), t('platform.did2'), t('platform.did3'), t('platform.did4')],
      how: t('platform.how'),
      outcome: t('platform.outcome'),
    },
    toolkit: {
      role: t('toolkit.role'),
      when: t('toolkit.when'),
      figures: [
        { label: t('toolkit.figure1.label'), value: t('toolkit.figure1.value') },
        { label: t('toolkit.figure2.label'), value: t('toolkit.figure2.value') },
        { label: t('toolkit.figure3.label'), value: t('toolkit.figure3.value') },
      ],
      problem: t('toolkit.problem'),
      did: [t('toolkit.did1'), t('toolkit.did2'), t('toolkit.did3'), t('toolkit.did4')],
      how: t('toolkit.how'),
      outcome: t('toolkit.outcome'),
    },
    notifications: {
      role: t('notifications.role'),
      when: t('notifications.when'),
      figures: [
        { label: t('notifications.figure1.label'), value: t('notifications.figure1.value') },
        { label: t('notifications.figure2.label'), value: t('notifications.figure2.value') },
        { label: t('notifications.figure3.label'), value: t('notifications.figure3.value') },
      ],
      problem: t('notifications.problem'),
      did: [
        t('notifications.did1'),
        t('notifications.did2'),
        t('notifications.did3'),
        t('notifications.did4'),
      ],
      how: t('notifications.how'),
      outcome: t('notifications.outcome'),
    },
    'design-system': {
      role: t('designSystem.role'),
      when: t('designSystem.when'),
      figures: [
        { label: t('designSystem.figure1.label'), value: t('designSystem.figure1.value') },
        { label: t('designSystem.figure2.label'), value: t('designSystem.figure2.value') },
        { label: t('designSystem.figure3.label'), value: t('designSystem.figure3.value') },
      ],
      problem: t('designSystem.problem'),
      did: [
        t('designSystem.did1'),
        t('designSystem.did2'),
        t('designSystem.did3'),
        t('designSystem.did4'),
      ],
      how: t('designSystem.how'),
      outcome: t('designSystem.outcome'),
    },
    cv: {
      role: t('cv.role'),
      when: t('cv.when'),
      figures: [
        { label: t('cv.figure1.label'), value: t('cv.figure1.value') },
        { label: t('cv.figure2.label'), value: t('cv.figure2.value') },
        { label: t('cv.figure3.label'), value: t('cv.figure3.value') },
      ],
      problem: t('cv.problem'),
      did: [t('cv.did1'), t('cv.did2'), t('cv.did3'), t('cv.did4')],
      how: t('cv.how'),
      outcome: t('cv.outcome'),
    },
  };
}

export function caseStudyOf(
  id: string,
  projectsTitle: string,
  projects: readonly Project[],
  texts: Record<CaseStudyId, CaseStudyTexts>
): CaseStudy | undefined {
  const written = projects.filter(hasCaseStudy);
  const index = written.findIndex((project) => project.id === id);
  const project = written[index];
  const next = written[(index + 1) % written.length];
  if (project === undefined || next === undefined) {
    return undefined;
  }
  return { ...texts[project.id], project, code: codeOf[project.id], next, projectsTitle };
}

export async function readCaseStudy(id: string): Promise<CaseStudy | undefined> {
  const cv = await readCv();
  const texts = caseStudyTextsOf(await getTranslations('caseStudy'));
  return caseStudyOf(id, cv.projects.title, cv.projects.items, texts);
}
