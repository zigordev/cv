import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../../test/locale.ts';
import { asHtml, textsIn } from '../../../../../test/texts.ts';
import { homeOf, type Locale, locales, pathIn } from '../../../../i18n/locales.ts';
import { messagesOf } from '../../../../i18n/messages.ts';
import { caseStudyIds, readCaseStudy } from './case-studies.ts';
import CaseStudyPage, { generateMetadata } from './page.tsx';

const notFound = expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });

function propsOf(locale: string, project: string) {
  return { params: Promise.resolve({ locale, project }) };
}

async function caseStudyPage(locale: Locale, project: string): Promise<string> {
  testLocale.current = locale;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await CaseStudyPage(propsOf(locale, project))}
    </NextIntlClientProvider>
  );
}

function prefixOf(locale: Locale): string {
  return locale === 'en' ? '' : `/${locale}`;
}

describe('a case study', () => {
  it('opens with the way back to the projects, its label, its title with its status, and its line, in every language', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      for (const id of caseStudyIds) {
        const html = await caseStudyPage(locale, id);
        const caseStudy = await readCaseStudy(id);
        const project = caseStudy?.project;
        expect(html).toContain(`<nav aria-label="${asHtml(t('caseStudy.breadcrumbs'))}"`);
        expect(html).toContain(`href="${homeOf(locale)}#projects" class="ds-breadcrumbs__link">`);
        expect(html).toContain(asHtml(t('cv.projects.title')));
        expect(html).toContain(`aria-current="page">${asHtml(project?.title ?? '')}</span>`);
        expect(html).toContain(asHtml(t('caseStudy.label', { kind: project?.kind ?? '' })));
        expect(html).toContain(`>${asHtml(project?.title ?? '')}</h1>`);
        expect(html).toContain(asHtml(project?.status ?? ''));
        expect(html).toContain(asHtml(project?.description ?? ''));
      }
    }
  });

  it('marks every project as live, this CV too, in every language', async () => {
    for (const locale of locales) {
      for (const id of caseStudyIds) {
        const html = await caseStudyPage(locale, id);
        const status = (await readCaseStudy(id))?.project.status ?? '';
        expect(status).toBe(textsIn(locale)('cv.projects.platform.status'));
        expect(html).toMatch(new RegExp(`data-tone="success"[^>]*>${asHtml(status)}<`));
      }
    }
  });

  it('gives the role, the dates, the stack and the code, which breaks only after a slash, then its three numbers', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await caseStudyPage(locale, 'platform');
      const facts = [
        t('caseStudy.role'),
        t('caseStudy.platform.role'),
        t('caseStudy.when'),
        t('caseStudy.platform.when'),
        t('caseStudy.stack'),
        'TypeScript · OpenTofu · AWS',
        t('caseStudy.code'),
        '<a href="https://github.com/zigordev/platform" target="_blank" rel="noopener">github.com/<wbr/>zigordev/<wbr/>platform<svg',
        `</svg><span class="ds-visually-hidden"> ${t('app.newTab')}</span></a>`,
        t('caseStudy.platform.figure1.label'),
        t('caseStudy.platform.figure1.value'),
        t('caseStudy.platform.figure2.label'),
        t('caseStudy.platform.figure2.value'),
        t('caseStudy.platform.figure3.label'),
        t('caseStudy.platform.figure3.value'),
      ].map((fact) => (fact.startsWith('<') ? fact : asHtml(fact)));
      const places = facts.map((fact) => html.indexOf(fact));
      expect(places).not.toContain(-1);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
  });

  it('tells the problem, what I did, how it works and the outcome, in that order', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await caseStudyPage(locale, 'notifications');
      const story = [
        `<h2>${asHtml(t('caseStudy.problem'))}</h2>`,
        `<p>${asHtml(t('caseStudy.notifications.problem'))}</p>`,
        `<h2>${asHtml(t('caseStudy.did'))}</h2>`,
        `<li>${asHtml(t('caseStudy.notifications.did1'))}</li>`,
        `<li>${asHtml(t('caseStudy.notifications.did4'))}</li>`,
        `<h2>${asHtml(t('caseStudy.how'))}</h2>`,
        `<p>${asHtml(t('caseStudy.notifications.how'))}</p>`,
        `<h2>${asHtml(t('caseStudy.outcome'))}</h2>`,
        `<p>${asHtml(t('caseStudy.notifications.outcome'))}</p>`,
      ];
      const places = story.map((part) => html.indexOf(part));
      expect(places).not.toContain(-1);
      expect(places).toEqual([...places].sort((a, b) => a - b));
    }
  });

  it('ends with the next project, and the last leads back to the first', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const ids = [...caseStudyIds];
      for (const [index, id] of ids.entries()) {
        const next = ids[(index + 1) % ids.length] ?? '';
        const nextTitle = (await readCaseStudy(next))?.project.title ?? '';
        const html = await caseStudyPage(locale, id);
        const end = html.slice(html.lastIndexOf(asHtml(t('caseStudy.next'))));
        expect(end).toContain(
          `<a href="${prefixOf(locale)}/projects/${next}">${asHtml(nextTitle)}</a>`
        );
        expect(end).toContain('lucide-arrow-right');
        expect(html.indexOf(asHtml(t('caseStudy.outcome')))).toBeLessThan(
          html.lastIndexOf(asHtml(t('caseStudy.next')))
        );
      }
    }
  });

  it('names itself in the title and its line in the description of the page', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      expect(await generateMetadata(propsOf(locale, 'design-system'))).toMatchObject({
        title: t('caseStudy.metaTitle', { title: t('cv.projects.designSystem.title') }),
        description: t('cv.projects.designSystem.description'),
        alternates: { canonical: pathIn(locale, '/projects/design-system') },
        openGraph: { type: 'website', url: pathIn(locale, '/projects/design-system') },
      });
    }
  });

  it('is not found for an address that names no project, or no language', async () => {
    await expect(CaseStudyPage(propsOf('en', 'no-such-project'))).rejects.toThrow(notFound);
    await expect(generateMetadata(propsOf('en', 'no-such-project'))).rejects.toThrow(notFound);
    await expect(CaseStudyPage(propsOf('fr', 'platform'))).rejects.toThrow(notFound);
  });
});
