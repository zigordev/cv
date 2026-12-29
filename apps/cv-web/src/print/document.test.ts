import { describe, expect, it } from 'vitest';
import { locales } from '../i18n/locales.ts';
import { cvIn, escapeHtml, linksOf, printDocument, spokenOf, titleOf } from './document.ts';
import { sectionsOf } from './rules.ts';

describe('the print page', () => {
  it('escapes the five characters that HTML reads as markup', () => {
    expect(escapeHtml(`<a href="x">Tom & Jerry's</a>`)).toBe(
      '&lt;a href=&quot;x&quot;&gt;Tom &amp; Jerry&#39;s&lt;/a&gt;'
    );
  });

  it('is titled "Zigor López, CV" in every language', () => {
    for (const locale of locales) {
      expect(titleOf(cvIn(locale))).toBe('Zigor López, CV');
    }
  });

  it('writes the site in the language of the page and the profiles out in full', () => {
    expect(linksOf(cvIn('en'), 'en')).toEqual([
      { label: 'cv.zigordev.com', href: 'https://cv.zigordev.com' },
      { label: 'github.com/zigordev', href: 'https://github.com/zigordev' },
      {
        label: 'linkedin.com/in/zigor-lópez-san-pelayo-728660239',
        href: 'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
      },
    ]);
    expect(linksOf(cvIn('es'), 'es')[0]).toEqual({
      label: 'cv.zigordev.com/es',
      href: 'https://cv.zigordev.com/es',
    });
  });

  it('says each spoken language on one line, with its level in lower case', () => {
    expect(spokenOf(cvIn('en'), 'en')).toBe('Spanish (native), Basque (native), English (fluent)');
  });

  it.each(locales)(
    'is one column in %s, in reading order, with the projects on page 2',
    (locale) => {
      const cv = cvIn(locale);
      const html = printDocument({ cv, locale, styles: 'body{}' });
      expect(html.startsWith('<!doctype html>\n')).toBe(true);
      expect(html).toContain(`<html lang="${locale}" data-product="cv" data-mode="light">`);
      expect(html).toContain(`<title>${escapeHtml(titleOf(cv))}</title><style>body{}</style>`);
      const head = html.indexOf(`<h1>${escapeHtml(cv.name)}</h1>`);
      const title = html.indexOf(`<p class="title">${escapeHtml(cv.hero.label)}</p>`);
      const links = html.indexOf('<p class="links"><a href="https://cv.zigordev.com');
      expect(head).toBeGreaterThan(0);
      expect(title).toBeGreaterThan(head);
      expect(links).toBeGreaterThan(title);
      const headings = [...html.matchAll(/<h2>(.*?)<\/h2>/g)].map((match) => match[1]);
      expect(headings).toEqual(sectionsOf(cv).map(escapeHtml));
      expect(html).toContain(`<section class="projects"><h2>${escapeHtml(cv.projects.title)}</h2>`);
      expect(html.match(/<div class="job">/g)).toHaveLength(
        cv.experience.jobs.length + cv.projects.items.length
      );
      const work = cv.experience.jobs.flatMap((job) => job.work);
      expect(html.match(/<div class="work"><p>/g)).toHaveLength(work.length);
      expect(html.match(/<ul>/g)).toHaveLength(work.filter(({ points }) => points.length).length);
      expect(html).not.toContain('<ul></ul>');
      expect(html.match(/<\/div><p class="stack">/g)).toHaveLength(cv.experience.jobs.length);
      expect(html).not.toMatch(/<script|<img|<header|<footer|@/);
    }
  );

  it('gives each product of a job its own sentence, with its points under it', () => {
    const cv = cvIn('en');
    const html = printDocument({ cv, locale: 'en', styles: '' });
    const [risk, project, viewer] = cv.experience.jobs[0]?.work ?? [];
    expect(risk?.points).toHaveLength(1);
    expect(html).toContain(
      [
        `<div class="work"><p>${escapeHtml(risk?.summary ?? '')}</p>`,
        `<ul><li>${escapeHtml(risk?.points[0] ?? '')}</li></ul></div>`,
        `<div class="work"><p>${escapeHtml(project?.summary ?? '')}</p></div>`,
        `<div class="work"><p>${escapeHtml(viewer?.summary ?? '')}</p></div>`,
        '<p class="stack">',
      ].join('')
    );
  });

  it('escapes every text it prints', () => {
    const cv = { ...cvIn('en'), name: '<b>Zigor</b>' };
    const html = printDocument({ cv, locale: 'en', styles: '' });
    expect(html).toContain('<title>&lt;b&gt;Zigor&lt;/b&gt;, CV</title>');
    expect(html).toContain('<h1>&lt;b&gt;Zigor&lt;/b&gt;</h1>');
    expect(html).not.toContain('<b>Zigor</b>');
  });
});
