import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder, stubAppEnv } from '../../../../../test/env.ts';
import { pngOf } from '../../../../../test/png.ts';
import { textsIn } from '../../../../../test/texts.ts';
import Image, { generateImageMetadata } from './opengraph-image.tsx';

beforeEach(() => {
  stubAppEnv();
  runInAppFolder();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("a case study's share image", () => {
  it('names the project and its kind, in the language of the page', async () => {
    const t = textsIn('eu');
    const label = t('caseStudy.label', { kind: t('cv.projects.platform.kind') });

    expect(await generateImageMetadata({ params: { locale: 'eu', project: 'platform' } })).toEqual([
      {
        id: 'share',
        alt: `${t('cv.projects.platform.title')}. ${label}. ${t('cv.name')}`,
        size: { width: 1200, height: 630 },
        contentType: 'image/png',
      },
    ]);
    const png = await pngOf(
      await Image({ params: Promise.resolve({ locale: 'eu', project: 'platform' }) })
    );
    expect([png.width, png.height]).toEqual([1200, 630]);
  });

  it('is missing for a project or a language the CV lacks', async () => {
    for (const params of [
      { locale: 'en', project: 'no-such-project' },
      { locale: 'fr', project: 'platform' },
    ]) {
      expect(await generateImageMetadata({ params })).toEqual([]);
      expect((await Image({ params: Promise.resolve(params) })).status).toBe(404);
    }
  });
});
