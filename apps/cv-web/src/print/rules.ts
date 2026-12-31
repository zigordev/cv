import type { Cv, Job } from '../app/[locale]/cv.ts';
import type { Locale } from '../i18n/locales.ts';
import { linksOf, spokenOf, titleOf } from './document.ts';

export interface ReadPdf {
  readonly title: string;
  readonly language: string;
  readonly tagged: boolean;
  readonly fonts: number;
  readonly type3Fonts: number;
  readonly colors: readonly string[];
  readonly outline: readonly string[];
  readonly pages: readonly (readonly string[])[];
}

export const standardNames: Readonly<Record<Locale, readonly string[]>> = {
  en: ['Experience', 'Skills', 'Education', 'Languages', 'Projects'],
  es: ['Experiencia', 'Habilidades', 'Formación', 'Idiomas', 'Proyectos'],
};

export function sectionsOf(cv: Cv): string[] {
  return [
    cv.experience.title,
    cv.skills.title,
    cv.education.title,
    cv.languages.title,
    cv.projects.title,
  ];
}

export function contactLineOf(cv: Cv, locale: Locale): string {
  return linksOf(cv, locale)
    .map((link) => link.label)
    .join(' · ');
}

export function jobLineOf(job: Job): string {
  return `${job.role}, ${job.org} ${job.dates}`;
}

export function shapeOf(text: string): string {
  return text.replace(/\p{L}+/gu, 'a').replace(/\d+/g, '9');
}

export function squeeze(text: string): string {
  return text.replace(/\s+/g, ' ').trim();
}

export function textOf(lines: readonly string[]): string {
  return lines.reduce((text, line) => {
    if (text === '') {
      return line;
    }
    return text.endsWith('-') ? `${text}${line}` : `${text} ${line}`;
  }, '');
}

export function spanOf(dates: string): readonly [string, string] | null {
  const ends = dates.split(' — ');
  return ends.length === 2 ? (ends as [string, string]) : null;
}

export function datesBroken(jobs: readonly Job[]): string[] {
  const spans = jobs.map((job) => ({ job, span: spanOf(job.dates) }));
  const malformed = spans.filter(({ span }) => span === null);
  if (malformed.length > 0) {
    return malformed.map(
      ({ job }) => `the dates of ${job.id} are not a start and an end: ${job.dates}`
    );
  }
  const pairs = spans.map(({ span }) => span).filter((span) => span !== null);
  const starts = new Set(pairs.map(([start]) => shapeOf(start)));
  const open = new Set(pairs.map(([, end]) => end).filter((end) => !starts.has(shapeOf(end))));
  const broken: string[] = [];
  if (starts.size !== 1) {
    broken.push(`the jobs' dates start in ${starts.size} formats`);
  }
  if (open.size > 1) {
    broken.push(`the jobs' open ends read ${open.size} ways: ${[...open].join(', ')}`);
  }
  return broken;
}

export function orderBroken(lines: readonly string[], order: readonly string[]): string[] {
  const missing = order.filter((line) => !lines.includes(line));
  if (missing.length > 0) {
    return missing.map((line) => `no line reads "${line}"`);
  }
  let last = -1;
  for (const line of order) {
    const place = lines.indexOf(line);
    if (place < last) {
      return [`"${line}" comes too early, out of reading order`];
    }
    last = place;
  }
  return [];
}

export function sentencesOf(job: Job): string[] {
  return job.work.flatMap(({ summary, points }) => [summary, ...points]);
}

export function wholeTextsOf(cv: Cv, locale: Locale): string[] {
  return [
    ...cv.experience.jobs.flatMap((job) => [...sentencesOf(job), job.stack]),
    ...cv.skills.groups.map((group) => `${group.name}: ${group.items.join(', ')}`),
    ...cv.education.studies.map((study) => `${study.degree}, ${study.school} ${study.dates}`),
    spokenOf(cv, locale),
    ...cv.projects.items.flatMap((project) => [
      `${project.title} · ${project.kind} ${project.status}`,
      project.description,
      project.stack,
    ]),
  ];
}

function fileBroken(pdf: ReadPdf, cv: Cv, locale: Locale): string[] {
  const broken: string[] = [];
  if (pdf.fonts === 0) {
    broken.push('the check finds no font in the file, so it cannot see what kind each one is');
  }
  if (pdf.type3Fonts > 0) {
    broken.push(`Type 3 fonts show, whose letters are drawn as shapes: ${pdf.type3Fonts} in all`);
  }
  if (pdf.colors.length !== 2) {
    broken.push(
      `the text shows in ${pdf.colors.length} colours, not in one ink with the accent for the headings: ${pdf.colors.join(', ')}`
    );
  }
  if (pdf.title !== titleOf(cv)) {
    broken.push(`the title is "${pdf.title}", not "${titleOf(cv)}"`);
  }
  if (pdf.language !== locale) {
    broken.push(`the language is "${pdf.language}", not "${locale}"`);
  }
  if (!pdf.tagged) {
    broken.push('the file is not tagged');
  }
  const bookmarks = [cv.name, ...sectionsOf(cv)];
  if (pdf.outline.join('|') !== bookmarks.join('|')) {
    broken.push(`the bookmarks read "${pdf.outline.join(', ')}", not "${bookmarks.join(', ')}"`);
  }
  return broken;
}

function layoutBroken(pdf: ReadPdf, cv: Cv, locale: Locale): string[] {
  const broken: string[] = [];
  const lines = pdf.pages.flat();
  const sections = sectionsOf(cv);
  const names = standardNames[locale];
  sections.forEach((section, index) => {
    if (section !== names[index]) {
      broken.push(`the section "${section}" is not the standard name "${names[index]}"`);
    }
  });
  broken.push(
    ...orderBroken(lines, [cv.name, cv.hero.label, contactLineOf(cv, locale), ...sections])
  );
  if (pdf.pages.length !== 2) {
    broken.push(`the file has ${pdf.pages.length} page${pdf.pages.length === 1 ? '' : 's'}, not 2`);
  }
  const second = pdf.pages[1]?.[0] ?? '';
  if (second !== cv.projects.title) {
    broken.push(`page 2 starts with "${second}", not "${cv.projects.title}"`);
  }
  const named = lines.filter((line) => line.includes(cv.name)).length;
  if (named > 1) {
    broken.push(`the name shows on ${named} lines, so a page header or footer repeats it`);
  }
  const numbers = lines.filter((line) => /^\d+(?:\s*\/\s*\d+)?$/.test(line));
  if (numbers.length > 0) {
    broken.push(`page numbers show: ${numbers.join(', ')}`);
  }
  for (const job of cv.experience.jobs) {
    if (!lines.includes(jobLineOf(job))) {
      broken.push(`no line reads "${jobLineOf(job)}"`);
    }
  }
  broken.push(...datesBroken(cv.experience.jobs));
  return broken;
}

function wordsBroken(pdf: ReadPdf, cv: Cv, locale: Locale): string[] {
  const broken: string[] = [];
  const text = squeeze(textOf(pdf.pages.flat()));
  if (/[\w.+-]+@[\w-]+\.\w/.test(text)) {
    broken.push('an email address shows');
  }
  const unlinked = linksOf(cv, locale).reduce(
    (rest, link) => rest.replaceAll(link.label, ''),
    text
  );
  if (/\d(?:[\s.-]?\d){8,}/.test(unlinked)) {
    broken.push('a phone number shows');
  }
  const joined = [...text].filter((letter) => letter >= '\uFB00' && letter <= '\uFB06');
  if (joined.length > 0) {
    broken.push(`joined letters show, such as "${joined[0]}": ${joined.length} in all`);
  }
  for (const part of wholeTextsOf(cv, locale)) {
    if (!text.includes(squeeze(part))) {
      broken.push(`the text "${part}" is missing or split`);
    }
  }
  return broken;
}

export function brokenRules(pdf: ReadPdf, cv: Cv, locale: Locale): string[] {
  return [
    ...fileBroken(pdf, cv, locale),
    ...layoutBroken(pdf, cv, locale),
    ...wordsBroken(pdf, cv, locale),
  ];
}
