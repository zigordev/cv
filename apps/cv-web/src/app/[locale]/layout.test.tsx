import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testFlags } from '../../../test/flags.ts';
import { testLocale } from '../../../test/locale.ts';
import { asHtml, textsIn } from '../../../test/texts.ts';
import { locales } from '../../i18n/locales.ts';
import { getPathname } from '../../i18n/navigation.ts';
import { pdfPathOf } from '../../print/file.ts';
import { generateMetadata } from './layout.tsx';

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
  useParams: () => ({ locale: testLocale.current }),
  useRouter: () => ({}),
}));

beforeEach(() => {
  vi.stubEnv('OTEL_SERVICE_NAME', 'cv-web');
  vi.stubEnv('APP_URL', 'http://cv.localhost');
  vi.stubEnv('API_URL', 'http://cv-api:3000');
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function layout(children: string): Promise<string> {
  const { default: LocaleLayout } = await import('./layout.tsx');
  return renderToStaticMarkup(
    await LocaleLayout({ children, params: Promise.resolve({ locale: testLocale.current }) })
  );
}

function between(html: string, start: string, end: string): string {
  const from = html.indexOf(start);
  return html.slice(from, html.indexOf(end, from) + end.length);
}

function textIn(html: string): string {
  return [...html.matchAll(/(?:^|>)([^<>]+)/g)].map(([, text]) => text).join('');
}

function linksIn(html: string): (string | undefined)[][] {
  return [...html.matchAll(/<a ([^>]*)>(.*?)<\/a>/g)].map(([, attributes = '', content = '']) => [
    attributes.match(/href="([^"]*)"/)?.[1],
    attributes.match(/aria-label="([^"]*)"/)?.[1],
    textIn(content),
  ]);
}

describe('the root layout', () => {
  it('wraps every page in the shell: a skip link, the top bar and one main, with nothing at the bottom', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    expect(html).toMatch(
      /^<html lang="en" data-product="cv" data-mode="system"><head><\/head><body><div class="ds-app-shell">/
    );
    expect(html).toContain(
      `<a class="ds-skip-link" href="#main">${asHtml(t('app.skipToContent'))}</a>`
    );
    expect(html).toMatch(
      /<main id="main" tabindex="-1" class="ds-app-shell__main"><div class="[^"]+">page<\/div><\/main>/
    );
    expect(html).toMatch(/<div class="ds-app-shell__top"><header class="ds-top-bar /);
    expect(html).not.toContain('ds-app-shell__nav');
    expect(html).not.toContain('ds-app-nav');
    expect(html).not.toContain('<footer');
    expect(html).not.toContain('aria-keyshortcuts');
    expect(html).not.toContain('role="dialog"');
    expect(await generateMetadata()).toEqual({
      title: t('app.title'),
      description: t('app.description'),
    });
  });

  it('starts the top bar with the initials, which a screen reader skips, and the name, going home', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const start = between(html, '<div class="ds-top-bar__start">', '</a>');
    expect(start).toMatch(
      new RegExp(`<a aria-label="${asHtml(t('cv.name'))}" class="ds-button [^"]+" [^>]*href="/">`)
    );
    expect(start).toMatch(/<span [^>]*aria-hidden="true" class="ds-avatar">/);
    expect(start).toContain('data-initials="ZL"');
    expect(start).toMatch(new RegExp(`<span>${asHtml(t('cv.name'))}</span></a>$`));
    expect(html).not.toContain('/photo');
    expect(html).not.toContain('<img');
  });

  it('shows the photo in place of the initials, and fetches it early, where a photo file is set', async () => {
    vi.stubEnv('PHOTO_FILE', '/files/photo.webp');
    const html = await layout('page');
    expect(html).toContain('<head><link rel="preload" as="image" href="/photo"/></head>');
    expect(between(html, '<div class="ds-top-bar__start">', '</a>')).toContain(
      '<img alt="" aria-hidden="true" src="/photo" class="ds-avatar__photo"/>'
    );
  });

  it('ends the top bar with the languages, and holds no link to a part of the home page', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    expect(html).not.toMatch(/href="[^"]*#(?!main")/);
    const end = html.slice(html.indexOf('<div class="ds-top-bar__end">'));
    expect(end).toMatch(
      /<button type="button"[^>]* aria-haspopup="menu" aria-expanded="false"[^>]* aria-labelledby="(\S+)label \1current" class="ds-language-selector__trigger">/
    );
    expect(end).toContain(`hidden="">${asHtml(t('language.label'))}</span>`);
    expect(end).toContain(
      `class="ds-language-selector__current" lang="en">${asHtml(t('language.en'))}</span>`
    );
    expect(html).not.toContain('role="menu"');
  });

  it('offers the PDF, the contact page and the profiles at the end of the top bar, before the languages', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const html = await layout('page');
      const end = html.slice(html.indexOf('<div class="ds-top-bar__end">'));
      expect(linksIn(end)).toEqual([
        [pdfPathOf(locale), t('cv.download'), t('cv.download')],
        [getPathname({ href: '/contact', locale }), t('cv.contact.title'), t('cv.contact.title')],
        ['https://github.com/zigordev', `GitHub ${t('app.newTab')}`, ''],
        [
          'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
          `LinkedIn ${t('app.newTab')}`,
          '',
        ],
      ]);
      expect(end.match(/<a [^>]*target="_blank" rel="noopener"/g)).toHaveLength(2);
      expect(end.indexOf('>LinkedIn<')).toBe(-1);
      expect(end.lastIndexOf('</a>')).toBeLessThan(end.indexOf('ds-language-selector'));
      expect(end).toContain(`<a href="${pdfPathOf(locale)}" download="zigor-lopez-cv.pdf"`);
    }
  });

  it('carries for a phone the PDF, the contact page and then a closed menu, with the profiles inside it only', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const nav = between(html, '<div class="ds-top-bar__nav">', '<div class="ds-top-bar__end">');
    expect(linksIn(nav)).toEqual([
      ['/zigor-lopez-cv.pdf', t('cv.download'), t('cv.download')],
      ['/contact', t('cv.contact.title'), t('cv.contact.title')],
    ]);
    const menu = nav.slice(nav.lastIndexOf('</a>')).match(/<button [^>]*>/)?.[0];
    expect(menu).toContain(`aria-label="${asHtml(t('cv.nav.menu'))}"`);
    expect(menu).toContain('aria-haspopup="dialog"');
    expect(menu).toContain('aria-expanded="false"');
    expect(html).not.toContain('ds-sheet');
  });

  it('holds one Ask field, first in the middle of the top bar, and none while cv-ask is off', async () => {
    for (const locale of locales) {
      testLocale.current = locale;
      const t = textsIn(locale);
      testFlags.askOn = false;
      expect(await layout('page')).not.toContain('ds-search-bar');

      testFlags.askOn = true;

      const html = await layout('page');
      expect(html.split('role="combobox"')).toHaveLength(2);
      const field = html.slice(html.indexOf('<div class="ds-top-bar__nav">'));
      expect(field).toMatch(
        /^<div class="ds-top-bar__nav"><div class="[^"]+"><div class="ds-search-bar" data-size="md">/
      );
      expect(field).toContain(`aria-label="${asHtml(t('search.label'))}"`);
      expect(field).toContain(`placeholder="${asHtml(t('search.ask.placeholder'))}"`);
      expect(field).toContain(`${asHtml(t('search.ask.button'))}</button>`);
      expect(field).toContain(
        `<span class="ds-search-bar__placeholder">${asHtml(t('search.ask.shortPlaceholder'))}</span>`
      );
      expect(html).toMatch(new RegExp(`<span class="[^"]+">${asHtml(t('cv.name'))}</span></a>`));
    }
  });

  it('renders the same with browser monitoring on, which starts in the browser only', async () => {
    vi.stubEnv('RUM_URL', '/rum');
    vi.stubEnv('OTEL_RESOURCE_ATTRIBUTES', 'deployment.environment.name=local');
    expect(await layout('page')).toMatch(
      /<main id="main" tabindex="-1" class="ds-app-shell__main"><div class="[^"]+">page<\/div><\/main>/
    );
  });

  it('says it all in Spanish', async () => {
    testLocale.current = 'es';
    const t = textsIn('es');
    const html = await layout('página');
    expect(html).toMatch(/^<html lang="es" data-product="cv" data-mode="system">/);
    expect(html).toContain(
      `class="ds-language-selector__current" lang="es">${asHtml(t('language.es'))}</span>`
    );
    expect(html).toContain(`>${asHtml(t('app.skipToContent'))}</a>`);
    expect(html).toMatch(/href="\/es"><span /);
    expect(html).toContain(`aria-label="${asHtml(t('cv.nav.menu'))}"`);
    expect(await generateMetadata()).toEqual({
      title: t('app.title'),
      description: t('app.description'),
    });
  });

  it('answers 404 for a language the app does not have', async () => {
    const { default: LocaleLayout } = await import('./layout.tsx');
    await expect(
      LocaleLayout({ children: 'page', params: Promise.resolve({ locale: 'fr' }) })
    ).rejects.toHaveProperty('digest', 'NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
