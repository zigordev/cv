import { createTranslator } from 'next-intl';
import type { Project } from '../app/[locale]/cv.ts';
import {
  hasProjectPage,
  type ProjectMap,
  type ProjectPageTexts,
  type ProjectWithPage,
  projectPageTextsOf,
} from '../app/[locale]/projects/[project]/project-pages.ts';
import { homeOf, type Locale, locales, pathIn, timeZone } from '../i18n/locales.ts';
import { messagesOf } from '../i18n/messages.ts';
import { cvIn } from '../print/document.ts';

export interface CorpusBlock {
  readonly text: string;
  readonly label: string;
  readonly path: string;
}

export interface Corpus {
  readonly title: string;
  readonly context: string;
  readonly blocks: readonly CorpusBlock[];
}

interface Headings {
  readonly role: string;
  readonly when: string;
  readonly stack: string;
  readonly how: string;
  readonly choices: string;
}

const languageNames: Readonly<Record<Locale, string>> = {
  en: 'English',
  es: 'Spanish',
  eu: 'Basque',
};

function sentence(text: string): string {
  const trimmed = text.trim();
  return /[.!?…]$/u.test(trimmed) ? trimmed : `${trimmed}.`;
}

function anchorIn(locale: Locale, id: string): string {
  return `${homeOf(locale)}#${id}`;
}

function introductionOf(project: Project, headings: Headings): string[] {
  return [
    `${project.title} (${project.kind}, ${project.status}). ${sentence(project.description)}`,
    `${headings.stack}: ${project.stack}`,
  ];
}

function projectBlock(
  locale: Locale,
  projectsTitle: string,
  project: Project,
  headings: Headings
): CorpusBlock {
  return {
    text: introductionOf(project, headings).join('\n'),
    label: `${projectsTitle} · ${project.title}`,
    path: anchorIn(locale, `projects-${project.id}`),
  };
}

function flowsOf(map: ProjectMap): string[] {
  const names = new Map(map.pieces.map(({ id, name }) => [id, name.replaceAll('\u00ad', '')]));
  return map.flows.map((flow) =>
    [
      sentence(flow.title),
      flow.text,
      ...flow.steps.map((step, index) => `${index + 1}. ${names.get(step.piece)}: ${step.text}`),
      ...(flow.note === undefined ? [] : [flow.note.text]),
    ].join(' ')
  );
}

function projectPageBlock(
  locale: Locale,
  projectsTitle: string,
  project: ProjectWithPage,
  texts: ProjectPageTexts,
  headings: Headings
): CorpusBlock {
  const figures = texts.figures.map((figure) => `${figure.label}: ${figure.value}`).join('; ');
  return {
    text: [
      ...introductionOf(project, headings),
      `${headings.role}: ${texts.role}`,
      `${headings.when}: ${texts.when}`,
      sentence(figures),
      `${headings.how}:`,
      ...flowsOf(texts.map),
      `${headings.choices}:`,
      ...texts.choices.map((choice) => `${choice.name}: ${choice.does} ${choice.why}`),
    ].join('\n'),
    label: `${projectsTitle} · ${project.title}`,
    path: pathIn(locale, `/projects/${project.id}`),
  };
}

export function corpusIn(locale: Locale): Corpus {
  const cv = cvIn(locale);
  const t = createTranslator({
    locale,
    messages: messagesOf(locale),
    timeZone,
    namespace: 'projectPage',
  });
  const headings: Headings = {
    role: t('role'),
    when: t('when'),
    stack: t('stack'),
    how: t('how'),
    choices: t('choices'),
  };
  const start: CorpusBlock = {
    text: `${cv.name}. ${sentence(cv.hero.label)} ${sentence(cv.hero.title)}`,
    label: cv.name,
    path: homeOf(locale),
  };
  const jobs = cv.experience.jobs.map((job) => ({
    text: [
      `${job.role}, ${job.org}, ${job.dates}.`,
      sentence(job.summary),
      ...job.points.map(sentence),
      `${headings.stack}: ${job.stack}.`,
    ].join(' '),
    label: `${cv.experience.title} · ${job.org}`,
    path: anchorIn(locale, `experience-${job.id}`),
  }));
  const projects = cv.projects.items.map((project) =>
    hasProjectPage(project)
      ? projectPageBlock(
          locale,
          cv.projects.title,
          project,
          projectPageTextsOf(project.id, t),
          headings
        )
      : projectBlock(locale, cv.projects.title, project, headings)
  );
  const skills = cv.skills.groups.map((group) => ({
    text: `${group.name}: ${group.items.join(', ')}.`,
    label: `${cv.skills.title} · ${group.name}`,
    path: anchorIn(locale, `skills-${group.id}`),
  }));
  const studies = cv.education.studies.map((study) => ({
    text: `${study.degree}, ${study.school}, ${study.dates}.`,
    label: `${cv.education.title} · ${study.degree}`,
    path: anchorIn(locale, `education-${study.id}`),
  }));
  const languages: CorpusBlock = {
    text: sentence(
      cv.languages.spoken.map((spoken) => `${spoken.name}: ${spoken.level}`).join('; ')
    ),
    label: cv.languages.title,
    path: anchorIn(locale, 'languages'),
  };
  return {
    title: `${cv.name} · CV`,
    context: `Language of this CV: ${languageNames[locale]}. Each content block is one self-contained part of the CV.`,
    blocks: [start, ...jobs, ...projects, ...skills, ...studies, languages],
  };
}

export function corpusModule(): string {
  const corpora = Object.fromEntries(locales.map((locale) => [locale, corpusIn(locale)]));
  return `export const corpus = ${JSON.stringify(corpora, null, 2)};\n`;
}
