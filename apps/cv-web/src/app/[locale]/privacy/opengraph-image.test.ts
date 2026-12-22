import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder, stubAppEnv } from '../../../../test/env.ts';
import { pngOf } from '../../../../test/png.ts';
import { textsIn } from '../../../../test/texts.ts';
import Image, { generateImageMetadata } from './opengraph-image.tsx';

beforeEach(() => {
  stubAppEnv();
  runInAppFolder();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("the privacy page's share image", () => {
  it('names the page under the hero label, in the language of the page', async () => {
    const t = textsIn('en');

    expect(await generateImageMetadata({ params: { locale: 'en' } })).toEqual([
      {
        id: 'share',
        alt: `${t('privacy.title')}. ${t('cv.hero.label')}. ${t('cv.name')}`,
        size: { width: 1200, height: 630 },
        contentType: 'image/png',
      },
    ]);
    const png = await pngOf(await Image({ params: Promise.resolve({ locale: 'en' }) }));
    expect([png.width, png.height]).toEqual([1200, 630]);
  });

  it('is missing for a language the CV lacks', async () => {
    expect(await generateImageMetadata({ params: { locale: 'fr' } })).toEqual([]);
    expect((await Image({ params: Promise.resolve({ locale: 'fr' }) })).status).toBe(404);
  });
});
