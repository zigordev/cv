import { createTranslator } from 'next-intl';
import { type Cv, cvOf, site, type Work, writtenOut } from '../app/[locale]/cv.ts';
import { homeOf, type Locale, timeZone } from '../i18n/locales.ts';
import { messagesOf } from '../i18n/messages.ts';

export interface PrintLink {
  readonly label: string;
  readonly href: string;
}

export interface PrintPage {
  readonly cv: Cv;
  readonly locale: Locale;
  readonly styles: string;
}

export function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function cvIn(locale: Locale): Cv {
  return cvOf(
    createTranslator({ locale, messages: messagesOf(locale), timeZone, namespace: 'cv' })
  );
}

export function titleOf(cv: Cv): string {
  return `${cv.name}, CV`;
}

export function linksOf(cv: Cv, locale: Locale): PrintLink[] {
  const home = homeOf(locale);
  const address = home === '/' ? site : `${site}${home}`;
  return [address, ...cv.contact.profiles.map((profile) => profile.href)].map((href) => ({
    label: writtenOut(href),
    href,
  }));
}

export function spokenOf(cv: Cv, locale: Locale): string {
  return cv.languages.spoken
    .map((spoken) => `${spoken.name} (${spoken.level.toLocaleLowerCase(locale)})`)
    .join(', ');
}

function row(main: string, date: string): string {
  return `<p class="row"><span>${main}</span><span class="date">${escapeHtml(date)}</span></p>`;
}

function listOf(points: readonly string[]): string {
  return `<ul>${points.map((point) => `<li>${escapeHtml(point)}</li>`).join('')}</ul>`;
}

function workOf({ summary, points }: Work): string {
  const list = points.length > 0 ? listOf(points) : '';
  return `<div class="work"><p>${escapeHtml(summary)}</p>${list}</div>`;
}

export function printDocument({ cv, locale, styles }: PrintPage): string {
  const e = escapeHtml;
  const links = linksOf(cv, locale)
    .map((link) => `<a href="${e(link.href)}">${e(link.label)}</a>`)
    .join(' · ');
  const jobs = cv.experience.jobs
    .map((job) =>
      [
        '<div class="job">',
        row(`<b>${e(job.role)}</b>, ${e(job.org)}`, job.dates),
        ...job.work.map(workOf),
        `<p class="stack">${e(job.stack)}</p>`,
        '</div>',
      ].join('')
    )
    .join('');
  const skills = cv.skills.groups
    .map((group) => `<p class="skill"><b>${e(group.name)}:</b> ${e(group.items.join(', '))}</p>`)
    .join('');
  const studies = cv.education.studies
    .map((study) => row(`<b>${e(study.degree)}</b>, ${e(study.school)}`, study.dates))
    .join('');
  const projects = cv.projects.items
    .map((project) =>
      [
        '<div class="job">',
        row(`<b>${e(project.title)}</b> · ${e(project.kind)}`, project.status),
        `<p>${e(project.description)}</p>`,
        `<p class="stack">${e(project.stack)}</p>`,
        '</div>',
      ].join('')
    )
    .join('');
  return [
    '<!doctype html>',
    `<html lang="${locale}" data-product="cv" data-mode="light">`,
    `<head><meta charset="utf-8"><title>${e(titleOf(cv))}</title><style>${styles}</style></head>`,
    '<body>',
    `<div class="head"><h1>${e(cv.name)}</h1><p class="title">${e(cv.hero.label)}</p><p class="links">${links}</p></div>`,
    `<section><h2>${e(cv.experience.title)}</h2>${jobs}</section>`,
    `<section><h2>${e(cv.skills.title)}</h2>${skills}</section>`,
    `<section><h2>${e(cv.education.title)}</h2>${studies}</section>`,
    `<section><h2>${e(cv.languages.title)}</h2><p>${e(spokenOf(cv, locale))}</p></section>`,
    `<section class="projects"><h2>${e(cv.projects.title)}</h2>${projects}</section>`,
    '</body>',
    '</html>',
  ].join('\n');
}
