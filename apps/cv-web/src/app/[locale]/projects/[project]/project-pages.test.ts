import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../../test/locale.ts';
import { textsIn } from '../../../../../test/texts.ts';
import { locales } from '../../../../i18n/locales.ts';
import { type Project, readCv } from '../../cv.ts';
import {
  codeOf,
  isProjectPageId,
  projectPageIds,
  projectWithPage,
  readProjectPage,
} from './project-pages.ts';

describe('the project pages', () => {
  it('are one for every live project of the CV, in the order of the home page', async () => {
    const cv = await readCv();
    const live = cv.projects.items.filter((project) => project.live);
    expect(live.map((project) => project.id)).toEqual([...projectPageIds]);
  });

  it('take their texts from the language of the page, with three numbers each', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const platform = await readProjectPage('platform');
      expect(platform?.role).toBe(t('projectPage.platform.role'));
      expect(platform?.projectsTitle).toBe(t('cv.projects.title'));
      expect(platform?.project.title).toBe(t('cv.projects.platform.title'));
      expect(platform?.map.flows[0].title).toBe(t('projectPage.platform.visit.title'));
      expect(platform?.choices.at(-1)?.why).toBe(t('projectPage.platform.choices.params.why'));
      for (const id of projectPageIds) {
        const page = await readProjectPage(id);
        expect(page?.project.id).toBe(id);
        expect(page?.figures).toHaveLength(3);
      }
    }
  });

  it('show three or four flows each, and say what each of at least nine pieces is for', async () => {
    for (const id of projectPageIds) {
      const page = await readProjectPage(id);
      expect([3, 4]).toContain(page?.map.flows.length);
      expect(page?.choices.length).toBeGreaterThanOrEqual(9);
      expect(new Set(page?.choices.map((choice) => choice.name)).size).toBe(page?.choices.length);
    }
  });

  it('link their code on GitHub, each its own repo, and the design system the toolkit that holds it', () => {
    expect(projectPageIds.map((id) => codeOf[id].map((link) => link.href))).toEqual([
      ['https://github.com/zigordev/platform'],
      ['https://github.com/zigordev/toolkit'],
      ['https://github.com/zigordev/notifications'],
      ['https://github.com/zigordev/toolkit'],
      ['https://github.com/zigordev/cv'],
    ]);
    for (const id of projectPageIds) {
      for (const link of codeOf[id]) {
        expect(link.href).toBe(`https://${link.label}`);
      }
    }
  });

  it('know no other address, and no project without a page', async () => {
    expect(isProjectPageId('design-system')).toBe(true);
    expect(isProjectPageId('designSystem')).toBe(false);
    expect(await readProjectPage('no-such-project')).toBeUndefined();
    expect(await readProjectPage('gpool')).toBeUndefined();
    const other: Project = {
      id: 'other',
      kind: 'Product',
      title: 'Another product',
      status: 'Live',
      live: true,
      description: 'A product with no page.',
      stack: 'Next.js',
      mark: { icon: 'bell' },
    };
    expect(projectWithPage('other', [other])).toBeUndefined();
    expect(projectWithPage('platform', [])).toBeUndefined();
  });
});
