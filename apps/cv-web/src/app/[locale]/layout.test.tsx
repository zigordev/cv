import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testFlags } from '../../../test/flags.ts';
import { testLocale } from '../../../test/locale.ts';
import { asHtml, textsIn } from '../../../test/texts.ts';
import { locales } from '../../i18n/locales.ts';
import { getPathname } from '../../i18n/navigation.ts';
import { pdfPathOf } from '../../print/file.ts';
import { generateMetadata } from './layout.tsx';

const route = vi.hoisted(() => ({ pathname: '/' }));

vi.mock('next/navigation', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  usePathname: () => route.pathname,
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
  route.pathname = '/';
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
      /^<html lang="en" data-product="cv" data-mode="system"><head><link rel="preload" as="image" href="\/photo"\/><\/head><body><div class="ds-app-shell">/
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

  it('starts the top bar with the photo, which a screen reader skips, and the name, going home', async () => {
    const t = textsIn('en');
    const start = between(await layout('page'), '<div class="ds-top-bar__start">', '</a>');
    expect(start).toMatch(
      new RegExp(`<a aria-label="${asHtml(t('cv.name'))}" class="ds-button [^"]+" [^>]*href="/">`)
    );
    expect(start).toMatch(/<span [^>]*aria-hidden="true" class="ds-avatar">/);
    expect(start).toContain(
      '<img alt="" aria-hidden="true" src="/photo" class="ds-avatar__photo"/>'
    );
    expect(start).toMatch(new RegExp(`<span class="[^"]+">${asHtml(t('cv.name'))}</span></a>$`));
  });

  it('puts the three parts in the middle of the top bar and the languages at its end', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const nav = between(html, '<div class="ds-header-nav ', '</nav>');
    expect(nav).toContain('data-switch-at="900"');
    expect(nav).toContain(`<nav aria-label="${asHtml(t('cv.nav.label'))}"`);
    expect(
      [...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((link) => link.slice(1))
    ).toEqual([
      ['/#experience', t('cv.nav.experience')],
      ['/#projects', t('cv.nav.projects')],
      ['/#skills', t('cv.nav.skills')],
    ]);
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

  it('offers the PDF and the contact page before the menu, and the profiles inside it only', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const nav = between(html, '<div class="ds-top-bar__nav">', '<div class="ds-header-nav ');
    expect(linksIn(nav)).toEqual([
      ['/zigor-lopez-cv.pdf', t('cv.download'), t('cv.download')],
      ['/contact', t('cv.contact.title'), t('cv.contact.title')],
    ]);
  });

  it('carries a closed menu for a narrow screen, after the links', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const nav = between(html, '<div class="ds-top-bar__nav">', '<div class="ds-top-bar__end">');
    expect(nav).toMatch(
      new RegExp(
        `</nav><button [^>]*aria-label="${asHtml(t('cv.nav.menu'))}"[^>]*class="ds-button ds-header-nav__menu"`
      )
    );
    expect(nav).toMatch(/aria-expanded="false"[^>]*class="ds-button ds-header-nav__menu"/);
    expect(html).not.toContain('ds-menu-sheet');
    expect(html).not.toContain('aria-current');
  });

  it('holds Ask before the menu and before the languages, away while the home page opens on its bar', async () => {
    const label = asHtml(textsIn('en')('search.ask.button'));
    const asks = (html: string) =>
      [...html.matchAll(/<button [^>]*aria-haspopup="dialog"[^>]*>(?:(?!<\/button>).)*<\/button>/g)]
        .map(([button]) => button)
        .filter((button) => button.includes(`>${label}</span>`));
    expect(asks(await layout('page'))).toEqual([]);

    testFlags.askOn = true;

    const home = await layout('page');
    expect(asks(home)).toHaveLength(2);
    expect(asks(home).every((button) => button.includes('data-away=""'))).toBe(true);
    expect(home.indexOf(asks(home)[0] ?? '')).toBeLessThan(home.indexOf('class="ds-header-nav'));
    expect(between(home, '<div class="ds-top-bar__end">', `${label}</span></button>`)).toBe(
      `<div class="ds-top-bar__end">${asks(home)[1]}`
    );

    route.pathname = '/contact';

    const contact = await layout('page');
    expect(asks(contact)).toHaveLength(2);
    expect(contact).not.toContain('data-away');
  });

  it('renders the same with browser monitoring on, which starts in the browser only', async () => {
    vi.stubEnv('RUM_URL', '/rum');
    vi.stubEnv('OTEL_RESOURCE_ATTRIBUTES', 'deployment.environment.name=local');
    expect(await layout('page')).toMatch(
      /<main id="main" tabindex="-1" class="ds-app-shell__main"><div class="[^"]+">page<\/div><\/main>/
    );
  });

  it('says it all in Spanish and in Basque, with the parts on that language’s home page', async () => {
    for (const locale of ['es', 'eu'] as const) {
      testLocale.current = locale;
      const t = textsIn(locale);
      const html = await layout('página');
      expect(html).toMatch(
        new RegExp(`^<html lang="${locale}" data-product="cv" data-mode="system">`)
      );
      expect(html).toContain(
        `class="ds-language-selector__current" lang="${locale}">${asHtml(t(`language.${locale}`))}</span>`
      );
      expect(html).toContain(`>${asHtml(t('app.skipToContent'))}</a>`);
      expect(html).toMatch(new RegExp(`href="/${locale}"><span `));
      expect(html).toContain(`<a href="/${locale}#projects" class="ds-header-nav__link">`);
      expect(html).toContain(`aria-label="${asHtml(t('cv.nav.menu'))}"`);
      expect(await generateMetadata()).toEqual({
        title: t('app.title'),
        description: t('app.description'),
      });
    }
  });

  it('answers 404 for a language the app does not have', async () => {
    const { default: LocaleLayout } = await import('./layout.tsx');
    await expect(
      LocaleLayout({ children: 'page', params: Promise.resolve({ locale: 'fr' }) })
    ).rejects.toHaveProperty('digest', 'NEXT_HTTP_ERROR_FALLBACK;404');
  });
});
