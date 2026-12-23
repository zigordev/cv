import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder, stubAppEnv } from '../../../test/env.ts';
import { pngOf } from '../../../test/png.ts';
import { textsIn } from '../../../test/texts.ts';
import Image, { generateImageMetadata } from './opengraph-image.tsx';

beforeEach(() => {
  stubAppEnv();
  runInAppFolder();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("the home page's share image", () => {
  it('shows the hero in the language of the page', async () => {
    const t = textsIn('eu');

    expect(await generateImageMetadata({ params: { locale: 'eu' } })).toEqual([
      {
        id: 'share',
        alt: `${t('cv.hero.title')}. ${t('cv.hero.label')}. ${t('cv.name')}`,
        size: { width: 1200, height: 630 },
        contentType: 'image/png',
      },
    ]);
    const png = await pngOf(await Image({ params: Promise.resolve({ locale: 'eu' }) }));
    expect([png.width, png.height]).toEqual([1200, 630]);
  });

  it('is missing for a language the CV lacks', async () => {
    expect(await generateImageMetadata({ params: { locale: 'fr' } })).toEqual([]);
    expect((await Image({ params: Promise.resolve({ locale: 'fr' }) })).status).toBe(404);
  });
});
