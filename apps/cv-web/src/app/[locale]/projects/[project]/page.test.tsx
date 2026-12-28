import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../../test/locale.ts';
import { asHtml, textsIn } from '../../../../../test/texts.ts';
import { homeOf, type Locale, locales, pathIn } from '../../../../i18n/locales.ts';
import { messagesOf } from '../../../../i18n/messages.ts';
import ProjectPage, { generateMetadata } from './page.tsx';
import { type ProjectPageId, projectPageIds, readProjectPage } from './project-pages.ts';

const notFound = expect.objectContaining({ digest: 'NEXT_HTTP_ERROR_FALLBACK;404' });

const textsOf = {
  platform: 'platform',
  toolkit: 'toolkit',
  notifications: 'notifications',
  'design-system': 'designSystem',
  cv: 'cv',
} as const satisfies Record<ProjectPageId, string>;

interface Texts {
  readonly [key: string]: string | Texts;
}

function everyTextIn(texts: Texts, path = ''): string[] {
  return Object.entries(texts).flatMap(([key, value]) =>
    typeof value === 'string' ? [`${path}${key}: ${value}`] : everyTextIn(value, `${path}${key}.`)
  );
}

function propsOf(locale: string, project: string) {
  return { params: Promise.resolve({ locale, project }) };
}

async function projectPage(locale: Locale, project: string): Promise<string> {
  testLocale.current = locale;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await ProjectPage(propsOf(locale, project))}
    </NextIntlClientProvider>
  );
}

function expectInOrder(html: string, parts: readonly string[]): void {
  let from = 0;
  for (const part of parts) {
    const place = html.indexOf(part, from);
    expect(place, `${part} is missing, or comes too early`).toBeGreaterThanOrEqual(from);
    from = place + part.length;
  }
}

describe('the page of a project', () => {
  it('opens with the way back to the projects, its kind, its title with its status, and its line, in every language', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        const project = (await readProjectPage(id))?.project;
        expect(html).toContain(`<nav aria-label="${asHtml(t('projectPage.breadcrumbs'))}"`);
        expect(html).toContain(`href="${homeOf(locale)}#projects" class="ds-breadcrumbs__link">`);
        expect(html).toContain(asHtml(t('cv.projects.title')));
        expect(html).toContain(`aria-current="page">${asHtml(project?.title ?? '')}</span>`);
        expect(html).toContain(`__label">${asHtml(project?.kind ?? '')}</p>`);
        expect(html).toContain(`>${asHtml(project?.title ?? '')}</h1>`);
        expect(html).toContain(asHtml(project?.status ?? ''));
        expect(html).toContain(asHtml(project?.description ?? ''));
      }
    }
  });

  it('marks every project as live, this CV too, in every language', async () => {
    for (const locale of locales) {
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        const status = (await readProjectPage(id))?.project.status ?? '';
        expect(status).toBe(textsIn(locale)('cv.projects.platform.status'));
        expect(html).toMatch(new RegExp(`data-tone="success"[^>]*>${asHtml(status)}<`));
      }
    }
  });

  it('gives the stack and the code, which breaks only after a slash and keeps its arrow', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      expectInOrder(
        await projectPage(locale, 'platform'),
        [
          t('projectPage.stack'),
          'TypeScript\u00a0· OpenTofu\u00a0· AWS',
          t('projectPage.code'),
          '<a href="https://github.com/zigordev/platform" target="_blank" rel="noopener">github.com/<wbr/>zigordev/<wbr/><span class=',
          '>platform<svg',
          `</svg></span><span class="ds-visually-hidden"> ${t('app.newTab')}</span></a>`,
        ].map((fact) => (fact.includes('<') ? fact : asHtml(fact)))
      );
    }
  });

  it('keeps a name of the stack whole, so that pg-boss never breaks after its hyphen', async () => {
    for (const locale of locales) {
      expect(await projectPage(locale, 'notifications')).toContain(
        'PostgreSQL\u00a0· pg-\u2060boss\u00a0· Amazon SES'
      );
    }
  });

  it('gives nothing else before it shows how it works: no role, no dates and no numbers', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        expect(html.match(/<dt\b[^>]*>/g)).toHaveLength(2);
        expect(html).toMatch(/<\/dl><section\b[^>]*>/);
        expect(html.split('</dl>')[1]).toContain(asHtml(t('projectPage.how')));
      }
    }
  });

  it('shows how it works on one map, a flow at a time, and every step of each flow in its order', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        const flows = (await readProjectPage(id))?.map.flows ?? [];
        expectInOrder(html, [
          `<h2 class="ds-page-section__title">${asHtml(t('projectPage.how'))}</h2>`,
          `aria-label="${asHtml(t('projectPage.show'))}"`,
          ...flows.map((flow) => `>${asHtml(flow.label)}</button>`),
          ...flows.flatMap((flow) => [
            `>${asHtml(flow.title)}</h3>`,
            `>${asHtml(flow.text)}</div>`,
            ...flow.steps.map((step) => `>${asHtml(step.text)}</div>`),
          ]),
        ]);
        expect(html.match(/class="ds-flow-map__flow" hidden=""/g)).toHaveLength(flows.length - 1);
      }
    }
  });

  it('ends with a table of its pieces: what each one does here, and why it is this one', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        const choices = (await readProjectPage(id))?.choices ?? [];
        expectInOrder(html, [
          `<h2 class="ds-page-section__title">${asHtml(t('projectPage.choices'))}</h2>`,
          `>${asHtml(t('projectPage.piece'))}</th>`,
          `>${asHtml(t('projectPage.does'))}</th>`,
          `>${asHtml(t('projectPage.why'))}</th>`,
          ...choices.flatMap(({ name, does, why }) => [
            `</span>${asHtml(name)}</span></span></th>`,
            asHtml(does),
            asHtml(why),
          ]),
        ]);
        expect(html.endsWith('</table></section></section></div>')).toBe(true);
        expect(html).not.toContain('/projects/');
      }
    }
  });

  it('shows every text that the messages hold for it', async () => {
    for (const locale of locales) {
      for (const id of projectPageIds) {
        const html = await projectPage(locale, id);
        const texts = everyTextIn(messagesOf(locale).projectPage[textsOf[id]]);
        expect(
          texts.filter((line) => !html.includes(asHtml(line.slice(line.indexOf(': ') + 2))))
        ).toEqual([]);
      }
    }
  });

  it('names itself in the title and its line in the description of the page', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      expect(await generateMetadata(propsOf(locale, 'design-system'))).toMatchObject({
        title: t('projectPage.metaTitle', { title: t('cv.projects.designSystem.title') }),
        description: t('cv.projects.designSystem.description'),
        alternates: { canonical: pathIn(locale, '/projects/design-system') },
        openGraph: { type: 'website', url: pathIn(locale, '/projects/design-system') },
      });
    }
  });

  it('is not found for an address that names no project, or no language', async () => {
    await expect(ProjectPage(propsOf('en', 'no-such-project'))).rejects.toThrow(notFound);
    await expect(generateMetadata(propsOf('en', 'no-such-project'))).rejects.toThrow(notFound);
    await expect(ProjectPage(propsOf('fr', 'platform'))).rejects.toThrow(notFound);
  });
});
