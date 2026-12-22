import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { testLocale } from '../../../test/locale.ts';
import { asHtml, textsIn } from '../../../test/texts.ts';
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

describe('the root layout', () => {
  it('wraps every page in the shell: a skip link, the top bar, the bottom bar and one main', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    expect(html).toMatch(
      /^<html lang="en" data-product="cv" data-mode="system"><head><link rel="preload" as="image" href="\/photo"\/><\/head><body><div class="ds-app-shell">/
    );
    expect(html).toContain(
      `<a class="ds-skip-link" href="#main">${asHtml(t('app.skipToContent'))}</a>`
    );
    expect(html).toMatch(
      /<main id="main" tabindex="-1" class="ds-app-shell__main"><div class="[^"]+">page<footer class="[^"]+"><a href="\/privacy">[^<]+<\/a><\/footer><\/div><\/main>/
    );
    expect(html).toContain(`<a href="/privacy">${asHtml(t('app.privacy'))}</a></footer>`);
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
    expect(start).toMatch(/<a class="ds-button" [^>]*href="\/">/);
    expect(start).toMatch(/<span [^>]*aria-hidden="true" class="ds-avatar">/);
    expect(start).toContain(
      '<img alt="" aria-hidden="true" src="/photo" class="ds-avatar__photo"/>'
    );
    expect(start).toMatch(new RegExp(`</span>${asHtml(t('cv.name'))}</a>$`));
  });

  it('puts the four parts in the middle of the top bar and the languages at its end', async () => {
    const t = textsIn('en');
    const html = await layout('page');
    const nav = between(html, '<div class="ds-header-nav"', '</nav>');
    expect(nav).toContain('data-switch-at="900"');
    expect(nav).toContain(`<nav aria-label="${asHtml(t('cv.nav.label'))}"`);
    expect(
      [...nav.matchAll(/<a href="([^"]+)"[^>]*>([^<]+)<\/a>/g)].map((link) => link.slice(1))
    ).toEqual([
      ['/#experience', t('cv.nav.experience')],
      ['/#projects', t('cv.nav.projects')],
      ['/#skills', t('cv.nav.skills')],
      ['/#contact', t('cv.nav.contact')],
    ]);
    const end = between(html, '<div class="ds-top-bar__end">', '</div>');
    expect(end).toMatch(
      /<button type="button"[^>]* aria-haspopup="menu" aria-expanded="false"[^>]* aria-labelledby="(\S+)label \1current" class="ds-language-selector__trigger">/
    );
    expect(end).toContain(`hidden="">${asHtml(t('language.label'))}</span>`);
    expect(end).toContain(
      `class="ds-language-selector__current" lang="en">${asHtml(t('language.en'))}</span>`
    );
    expect(html).not.toContain('role="menu"');
  });

  it('floats the bottom bar below 900 px, with three parts and Search, and its search closed', async () => {
    const t = textsIn('en');
    const bar = between(await layout('page'), '<div class="ds-app-shell__nav">', '</nav>');
    expect(bar).toContain(
      `<nav aria-label="${asHtml(t('cv.nav.label'))}" class="ds-app-nav" data-floating="" data-switch-at="900">`
    );
    expect([...bar.matchAll(/<a href="([^"]+)"/g)].map((link) => link[1])).toEqual([
      '/#experience',
      '/#projects',
      '/#contact',
    ]);
    expect(bar).toMatch(
      new RegExp(
        `<button type="button" class="ds-app-nav__link" aria-haspopup="dialog">.*${asHtml(t('search.button'))}</span></button>`
      )
    );
    expect(bar).not.toContain('aria-current');
  });

  it('renders the same with browser monitoring on, which starts in the browser only', async () => {
    vi.stubEnv('RUM_URL', '/rum');
    vi.stubEnv('OTEL_RESOURCE_ATTRIBUTES', 'deployment.environment.name=local');
    expect(await layout('page')).toMatch(
      /<main id="main" tabindex="-1" class="ds-app-shell__main"><div class="[^"]+">page<footer class="[^"]+"><a href="\/privacy">[^<]+<\/a><\/footer><\/div><\/main>/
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
      expect(html).toContain(
        `<a href="/${locale}/privacy">${asHtml(t('app.privacy'))}</a></footer>`
      );
      expect(html).toContain(`>${asHtml(t('search.button'))}</span></button>`);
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
