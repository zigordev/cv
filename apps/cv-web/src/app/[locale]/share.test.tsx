import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAppFolder, stubAppEnv } from '../../../test/env.ts';
import { layersWith } from '../../../test/layers.ts';
import { pngOf, pngSignature } from '../../../test/png.ts';
import { textsIn } from '../../../test/texts.ts';
import { logoOf } from './product-logo.ts';
import {
  altOf,
  fontFileOf,
  type ShareCard,
  ShareCardView,
  shareCardOf,
  shareImage,
  shareImageMetadataOf,
  shareImageOf,
  shareTheme,
  titleSizeOf,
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
  title: 'Zigor López',
  label: 'Product engineer · Bilbao, Spain',
  text: 'Simplicity leaves room for appreciation',
  site: 'cv.localhost',
  layers: [
    { id: 'base', name: 'Base', note: 'Shared base', href: '/projects/base' },
    { id: 'service', name: 'Service', note: 'Shared service', href: '/projects/service' },
    { id: 'app', name: 'App', note: 'Product', href: '/projects/app', logo: logoOf('cv') },
    {
      id: 'idea',
      name: 'Idea',
      note: 'Product',
      href: '#projects-idea',
      planned: true,
      logo: logoOf('gpool'),
    },
  ],
  chosen: 'base',
};

describe('the share card', () => {
  it('opens the home page with the name, the work and the owner’s line, in the language of the page', async () => {
    const t = textsIn('es');

    expect(await shareCardOf('es', 'home')).toMatchObject({
      title: t('cv.name'),
      label: t('cv.hero.label'),
      text: t('cv.hero.title'),
      site: 'cv.localhost',
      chosen: 'platform',
    });
  });

  it('names the contact and privacy pages over the name and the work', async () => {
    const t = textsIn('es');

    expect(await shareCardOf('es', 'contact')).toMatchObject({
      title: t('cv.contact.title'),
      label: t('cv.name'),
      text: t('cv.hero.label'),
    });
    expect(await shareCardOf('es', 'privacy')).toMatchObject({
      title: t('privacy.title'),
      label: t('cv.name'),
      text: t('cv.hero.label'),
    });
  });

  it('names a project with its kind, as its page does, and lights its layer', async () => {
    const t = textsIn('es');
    const shared = await shareCardOf('es', { project: 'design-system' });

    expect(shared).toMatchObject({
      title: t('cv.projects.designSystem.title'),
      label: t('cv.projects.designSystem.kind'),
      text: t('cv.name'),
      chosen: 'design-system',
    });
    expect(shared?.layers.map(({ id }) => id)).toEqual([
      'platform',
      'toolkit',
      'notifications',
      'design-system',
      'cv',
      'gpool',
      'trading-bot',
    ]);
  });

  it('has nothing for a language or a project the CV lacks', async () => {
    expect(await shareCardOf('fr', 'home')).toBeUndefined();
    expect(await shareCardOf('en', { project: 'no-such-project' })).toBeUndefined();
  });

  it('describes itself for a reader who cannot see it', () => {
    expect(altOf(card)).toBe(
      'Zigor López. Product engineer · Bilbao, Spain. Simplicity leaves room for appreciation'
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

  it('draws the title, the two lines, the address and the name of every layer', () => {
    const html = renderToStaticMarkup(<ShareCardView card={card} />);

    for (const text of [
      card.title,
      card.label,
      card.text,
      card.site,
      ...card.layers.map(({ name }) => name),
      'Shared base',
      'Shared service',
    ]) {
      expect(html).toContain(`>${text}</div>`);
    }
    expect(html).not.toContain('>Product</div>');
  });

  it('fills the one layer it is about, and tints what a product stands on', () => {
    const lit = `fill="${shareTheme['color-accent-solid']}"`;
    const under = `fill="${shareTheme['color-accent-soft']}"`;
    const about = (chosen: string) =>
      renderToStaticMarkup(<ShareCardView card={{ ...card, chosen }} />);

    expect(about('service').split(lit)).toHaveLength(2);
    expect(about('service')).not.toContain(under);
    expect(about('app').split(lit)).toHaveLength(2);
    expect(about('app').split(under)).toHaveLength(3);
  });

  it('has room for more products, and past nine shows their logos alone', () => {
    const of = (products: number) =>
      renderToStaticMarkup(<ShareCardView card={{ ...card, layers: layersWith(products) }} />);

    expect(of(9).split('<g ')).toHaveLength(10);
    expect(of(9)).toContain('>Idea 8</div>');
    expect(of(10).split('<g ')).toHaveLength(11);
    expect(of(10)).not.toContain('>Idea');
    expect(of(10)).toContain('>Service</div>');
  });

  it('draws a long title smaller, so it stays clear of the drawing', () => {
    expect(titleSizeOf('Zigor López')).toBe(92);
    expect(titleSizeOf('Notificaciones')).toBe(84);
  });

  it('reads the fixed Mona Sans from the app’s own packages', () => {
    expect(fontFileOf('/app', 600)).toBe(
      '/app/node_modules/@fontsource/mona-sans/files/mona-sans-latin-600-normal.woff'
    );
  });
});

describe('the share image', () => {
  it('is a 1200 × 630 PNG under 600 KB', async () => {
    const response = await shareImage(card);

    expect(response.headers.get('content-type')).toBe('image/png');
    expect(response.headers.get('cache-control')).toBe('public, max-age=3600');
    const png = await pngOf(response);
    expect(png.signature).toEqual(pngSignature);
    expect([png.width, png.height]).toEqual([1200, 630]);
    expect(png.bytes).toBeLessThan(600 * 1024);
  });

  it('is drawn for a page the CV has, and missing for one it lacks', async () => {
    expect((await shareImageOf('es', 'home')).status).toBe(200);
    expect((await shareImageOf('fr', 'home')).status).toBe(404);
    expect((await shareImageOf('en', { project: 'nope' })).status).toBe(404);
  });
});
