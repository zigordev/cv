import { nativeTheme } from '@zigordev/tokens/native';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder, stubAppEnv } from '../../../test/env.ts';
import { pngOf, pngSignature } from '../../../test/png.ts';
import { textsIn } from '../../../test/texts.ts';
import {
  altOf,
  fontFileOf,
  initialsOf,
  type ShareCard,
  ShareCardView,
  shareCardOf,
  shareImage,
  shareImageMetadataOf,
  shareImageOf,
  shareMode,
  statementSizeOf,
} from './share.tsx';

beforeEach(() => {
  stubAppEnv();
  runInAppFolder();
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

const card: ShareCard = {
  label: 'Product engineer · Bilbao, Spain',
  title: 'Simplicity leaves room for appreciation',
  name: 'Zigor López',
  site: 'cv.localhost',
  language: 'English',
};

describe('the share card', () => {
  it('shows the hero on the home page, in the language of the page', async () => {
    const t = textsIn('en');

    expect(await shareCardOf('en', 'home')).toEqual({
      label: t('cv.hero.label'),
      title: t('cv.hero.title'),
      name: t('cv.name'),
      site: 'cv.localhost',
      language: 'English',
    });
  });

  it('names the contact and privacy pages under the hero label', async () => {
    const es = textsIn('es');
    const eu = textsIn('eu');

    expect(await shareCardOf('es', 'contact')).toMatchObject({
      label: es('cv.hero.label'),
      title: es('cv.contact.title'),
      language: 'Español',
    });
    expect(await shareCardOf('eu', 'privacy')).toMatchObject({
      label: eu('cv.hero.label'),
      title: eu('privacy.title'),
      language: 'Euskara',
    });
  });

  it('names a case study with its kind, as its page does', async () => {
    const t = textsIn('es');
    const shared = await shareCardOf('es', { project: 'design-system' });

    expect(shared?.title).toBe(t('cv.projects.designSystem.title'));
    expect(shared?.label).toBe(t('caseStudy.label', { kind: t('cv.projects.designSystem.kind') }));
  });

  it('has nothing for a language or a project the CV lacks', async () => {
    expect(await shareCardOf('fr', 'home')).toBeUndefined();
    expect(await shareCardOf('en', { project: 'no-such-project' })).toBeUndefined();
  });

  it('describes itself for a reader who cannot see it', () => {
    expect(altOf(card)).toBe(
      'Simplicity leaves room for appreciation. Product engineer · Bilbao, Spain. Zigor López'
    );
    expect(shareImageMetadataOf(card)).toEqual([
      {
        id: 'share',
        alt: altOf(card),
        size: { width: 1200, height: 630 },
        contentType: 'image/png',
      },
    ]);
    expect(shareImageMetadataOf(undefined)).toEqual([]);
  });

  it('draws the initials, the address, the label, the title, the name and the language', () => {
    const html = renderToStaticMarkup(
      <ShareCardView card={card} theme={nativeTheme({ mode: 'light', product: 'cv' })} />
    );

    for (const text of ['ZL', card.site, card.label, card.title, card.name, card.language]) {
      expect(html).toContain(`>${text}</div>`);
    }
  });

  it('takes the initials of the first two names', () => {
    expect(initialsOf('Zigor López')).toBe('ZL');
    expect(initialsOf('  ane  ')).toBe('A');
    expect(initialsOf('Ane María López')).toBe('AM');
  });

  it('draws a long title smaller, so it keeps to two lines', () => {
    expect(statementSizeOf(card.title)).toBe(70);
    expect(statementSizeOf('La simplicidad deja espacio para la apreciación')).toBe(60);
  });

  it('reads the fixed Mona Sans from the app’s own packages', () => {
    expect(fontFileOf('/app', 600)).toBe(
      '/app/node_modules/@fontsource/mona-sans/files/mona-sans-latin-600-normal.woff'
    );
  });
});

describe('the share image', () => {
  it('is a 1200 × 630 PNG under 600 KB, in the light scheme unless told otherwise', async () => {
    expect(shareMode).toBe('light');
    for (const mode of ['light', 'dark'] as const) {
      const response = await shareImage(card, mode);

      expect(response.headers.get('content-type')).toBe('image/png');
      expect(response.headers.get('cache-control')).toBe('public, max-age=3600');
      const png = await pngOf(response);
      expect(png.signature).toEqual(pngSignature);
      expect([png.width, png.height]).toEqual([1200, 630]);
      expect(png.bytes).toBeLessThan(600 * 1024);
    }
  });

  it('is drawn for a page the CV has, and missing for one it lacks', async () => {
    expect((await shareImageOf('eu', 'home')).status).toBe(200);
    expect((await shareImageOf('fr', 'home')).status).toBe(404);
    expect((await shareImageOf('en', { project: 'nope' })).status).toBe(404);
  });
});
