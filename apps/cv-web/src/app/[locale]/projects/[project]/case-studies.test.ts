import { getTranslations } from 'next-intl/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../../test/locale.ts';
import { textsIn } from '../../../../../test/texts.ts';
import { locales } from '../../../../i18n/locales.ts';
import { type Project, readCv } from '../../cv.ts';
import {
  caseStudyIds,
  caseStudyOf,
  caseStudyTextsOf,
  codeOf,
  isCaseStudyId,
  readCaseStudy,
} from './case-studies.ts';

describe('the case studies', () => {
  it('are one for every live project of the CV, in the order of the home page', async () => {
    const cv = await readCv();
    const live = cv.projects.items.filter((project) => project.live);
    expect(live.map((project) => project.id)).toEqual([...caseStudyIds]);
  });

  it('lead each to the next project, and the last back to the first', async () => {
    const ids = [...caseStudyIds];
    for (const [index, id] of ids.entries()) {
      const caseStudy = await readCaseStudy(id);
      expect(caseStudy?.project.id).toBe(id);
      expect(caseStudy?.next.id).toBe(ids[(index + 1) % ids.length]);
    }
  });

  it('take their texts from the language of the page, with three numbers each', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const platform = await readCaseStudy('platform');
      expect(platform?.role).toBe(t('caseStudy.platform.role'));
      expect(platform?.projectsTitle).toBe(t('cv.projects.title'));
      expect(platform?.project.title).toBe(t('cv.projects.platform.title'));
      expect(platform?.did.at(-1)).toBe(t('caseStudy.platform.did4'));
      for (const id of caseStudyIds) {
        const caseStudy = await readCaseStudy(id);
        expect(caseStudy?.figures).toHaveLength(3);
        expect(caseStudy?.did.length).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('link their code on GitHub, each its own repo, and the design system the toolkit that holds it', () => {
    expect(caseStudyIds.map((id) => codeOf[id].map((link) => link.href))).toEqual([
      ['https://github.com/zigordev/platform'],
      ['https://github.com/zigordev/toolkit'],
      ['https://github.com/zigordev/notifications'],
      ['https://github.com/zigordev/toolkit'],
      ['https://github.com/zigordev/cv'],
    ]);
    for (const id of caseStudyIds) {
      for (const link of codeOf[id]) {
        expect(link.href).toBe(`https://${link.label}`);
      }
    }
  });

  it('know no other address, and no project without its texts', async () => {
    expect(isCaseStudyId('design-system')).toBe(true);
    expect(isCaseStudyId('designSystem')).toBe(false);
    expect(await readCaseStudy('no-such-project')).toBeUndefined();
    expect(await readCaseStudy('gpool')).toBeUndefined();
    const texts = caseStudyTextsOf(await getTranslations('caseStudy'));
    const other: Project = {
      id: 'other',
      kind: 'Product',
      title: 'Another product',
      status: 'Live',
      live: true,
      description: 'A product with no case study.',
      stack: 'Next.js',
      mark: { icon: 'bell' },
    };
    expect(caseStudyOf('other', 'Projects', [other], texts)).toBeUndefined();
    expect(caseStudyOf('platform', 'Projects', [], texts)).toBeUndefined();
  });
});
