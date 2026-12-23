import { type ChildProcess, spawn } from 'node:child_process';
import { lookup } from 'node:dns/promises';
import { existsSync, mkdtempSync, writeFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer, type Server, type ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import {
  type AddressInfo,
  createServer as createTcpServer,
  type Server as TcpServer,
} from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import AxeBuilder from '@axe-core/playwright';
import {
  type Browser,
  type BrowserContext,
  type BrowserContextOptions,
  chromium,
  type Page,
} from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readPdf } from '../print/read.ts';
import { cvIn } from '../src/print/document.ts';
import { pdfFileOf, pdfName } from '../src/print/file.ts';
import { brokenRules } from '../src/print/rules.ts';
import { pngOf, pngSignature } from '../test/png.ts';
import { textsIn } from '../test/texts.ts';

declare global {
  interface Window {
    blockedByPolicy: string[];
    ranWithoutNonce?: boolean;
  }
}

const folder = fileURLToPath(new URL('..', import.meta.url));
const next = createRequire(import.meta.url).resolve('next/dist/bin/next');
interface Visit {
  readonly path: string;
  readonly status: number;
}

const visits: readonly Visit[] = [
  { path: '/', status: 200 },
  { path: '/contact', status: 200 },
  { path: '/privacy', status: 200 },
  { path: '/projects/platform', status: 200 },
  { path: '/projects/notifications', status: 200 },
  { path: '/projects/design-system', status: 200 },
  { path: '/projects/cv', status: 200 },
  { path: '/no-such-page', status: 404 },
  { path: '/projects/no-such-project', status: 404 },
];

const locales = ['en', 'es', 'eu'] as const;

function addressIn(locale: (typeof locales)[number], path: string): string {
  if (locale === 'en') {
    return path;
  }
  return path === '/' ? `/${locale}` : `/${locale}${path}`;
}
const schemes = ['light', 'dark'] as const;

let api: Server;
let app: ChildProcess;
let output = '';
let base = '';
let browser: Browser;

function answer(response: ServerResponse, body: unknown, status = 200): void {
  response.writeHead(status, { 'content-type': 'application/json' });
  response.end(JSON.stringify(body));
}

function standInApi(): Server {
  return createServer((request, response) => {
    const path = new URL(request.url ?? '/', 'http://stand-in').pathname;
    if (path === '/health') {
      answer(response, { status: 'ok' });
    } else {
      response.writeHead(404);
      response.end();
    }
  });
}

function listenOn(server: TcpServer, port: number, host: string): Promise<boolean> {
  return new Promise((resolve) => {
    server.once('error', () => resolve(false));
    server.listen(port, host, () => resolve(true));
  });
}

async function freePort(): Promise<number> {
  const found = await lookup('localhost', { all: true });
  const [first = 'localhost', ...others] = [...new Set(found.map((entry) => entry.address))];
  for (let tries = 0; tries < 100; tries += 1) {
    const probe = createTcpServer();
    await listenOn(probe, 0, first);
    const { port } = probe.address() as AddressInfo;
    const checks = others.map((host) => ({ host, server: createTcpServer() }));
    const free = await Promise.all(checks.map(({ host, server }) => listenOn(server, port, host)));
    await Promise.all(
      [probe, ...checks.map(({ server }) => server)].map(
        (server) => new Promise((resolve) => server.close(resolve))
      )
    );
    if (free.every(Boolean)) {
      return port;
    }
  }
  throw new Error('no port was free on every address of localhost');
}

async function ready(seconds: number): Promise<void> {
  const deadline = Date.now() + seconds * 1000;
  while (Date.now() < deadline) {
    const up = await fetch(`${base}/health`).then(
      (response) => response.ok,
      () => false
    );
    if (up) {
      return;
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`the web app did not get ready:\n${output}`);
}

beforeAll(async () => {
  if (!existsSync(join(folder, '.next', 'BUILD_ID'))) {
    throw new Error('run pnpm build first');
  }
  if (!locales.every((locale) => existsSync(pdfFileOf(folder, locale)))) {
    throw new Error('run pnpm --dir apps/cv-web pdf first');
  }
  api = standInApi();
  await new Promise<void>((resolve) => api.listen(0, '127.0.0.1', resolve));
  const flags = JSON.parse(await readFile(join(folder, 'flags.json'), 'utf8'));
  flags.flags['cv-ask'].defaultVariant = 'on';
  const flagsFile = join(mkdtempSync(join(tmpdir(), 'cv-web-pages-')), 'flags.json');
  writeFileSync(flagsFile, JSON.stringify(flags));
  const port = await freePort();
  base = `http://localhost:${port}`;
  app = spawn(process.execPath, [next, 'start', '-p', String(port), '-H', 'localhost'], {
    cwd: folder,
    env: {
      PATH: process.env.PATH,
      NODE_ENV: 'production',
      NEXT_TELEMETRY_DISABLED: '1',
      OTEL_SERVICE_NAME: 'cv-web',
      LOG_LEVEL: 'warn',
      APP_URL: base,
      API_URL: `http://127.0.0.1:${(api.address() as AddressInfo).port}`,
      RUM_URL: '/rum',
      FLAGS_FILE: flagsFile,
      OTEL_RESOURCE_ATTRIBUTES: 'deployment.environment.name=test',
    },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  app.stdout?.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  app.stderr?.on('data', (chunk: Buffer) => {
    output += chunk.toString();
  });
  await ready(30);
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
  app?.kill('SIGKILL');
  await new Promise((resolve) => api?.close(resolve));
});

async function watchedContext(options: BrowserContextOptions = {}): Promise<BrowserContext> {
  const context = await browser.newContext(options);
  await context.route(`${base}/rum`, (route) => route.fulfill({ status: 204 }));
  await context.addInitScript(() => {
    window.blockedByPolicy = [];
    document.addEventListener('securitypolicyviolation', (event) => {
      window.blockedByPolicy.push(`${event.violatedDirective} ${event.blockedURI}`);
    });
  });
  return context;
}

const cases = visits.flatMap((visit) =>
  locales.flatMap((locale) => schemes.map((scheme) => ({ ...visit, locale, scheme })))
);

describe('every page', () => {
  it.each(cases)(
    '$path in $locale and $scheme has no axe finding and breaks no rule of the policy',
    async ({ path, status, locale, scheme }) => {
      const context = await watchedContext({ locale, colorScheme: scheme });
      const page = await context.newPage();
      const errors: string[] = [];
      const ownStatus = `the server responded with a status of ${status}`;
      page.on('console', (message) => {
        if (message.type() === 'error' && !(status !== 200 && message.text().includes(ownStatus))) {
          errors.push(message.text());
        }
      });
      page.on('pageerror', (error) => errors.push(error.message));

      try {
        const response = await page.goto(`${base}${addressIn(locale, path)}`, {
          waitUntil: 'networkidle',
        });

        expect(response?.status()).toBe(status);
        expect(page.url()).toBe(`${base}${addressIn(locale, path)}`);
        if (status === 200) {
          expect(response?.headers().link).toContain(
            `<${base}${addressIn('es', path)}>; rel="alternate"; hreflang="es"`
          );
          expect(response?.headers().link).toContain(
            `<${base}${addressIn('eu', path)}>; rel="alternate"; hreflang="eu"`
          );
          expect(response?.headers().link).toContain(
            `<${base}${path}>; rel="alternate"; hreflang="x-default"`
          );
        }
        expect(response?.headers()['content-security-policy']).toMatch(
          /script-src 'self' 'nonce-[^']+' 'strict-dynamic'/
        );
        expect(await page.getAttribute('html', 'lang')).toBe(locale);
        const { violations } = await new AxeBuilder({ page }).analyze();
        expect(
          violations.map(
            (violation) =>
              `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
          )
        ).toEqual([]);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
        expect(errors).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

async function findingsIn(page: Page): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).include('.ds-search-bar__popup').analyze();
  return violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
  );
}

describe('Ask in the search', () => {
  it.each(locales.flatMap((locale) => schemes.map((scheme) => ({ locale, scheme }))))(
    'in $locale and $scheme offers its questions and shows its answer with no axe finding, and breaks no rule of the policy',
    async ({ locale, scheme }) => {
      const t = textsIn(locale);
      const home = locale === 'en' ? '/' : `/${locale}`;
      const answer = 'Kafka carries the emails of the notifications service.';
      const context = await watchedContext({
        locale,
        colorScheme: scheme,
        reducedMotion: 'reduce',
      });
      await context.route(`${base}/api/v1/questions`, (route) =>
        route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            outcome: 'answered',
            answer,
            sources: [
              {
                label: t('cv.projects.notifications.title'),
                path: `${home}#projects-notifications`,
              },
              { label: t('cv.nav.projects'), path: addressIn(locale, '/projects/notifications') },
            ],
          }),
        })
      );
      const page = await context.newPage();
      const errors: string[] = [];
      page.on('console', (message) => {
        if (message.type() === 'error') {
          errors.push(message.text());
        }
      });
      page.on('pageerror', (error) => errors.push(error.message));

      try {
        await page.goto(`${base}${addressIn(locale, '/')}`, { waitUntil: 'networkidle' });
        await page.getByRole('combobox', { name: t('search.label') }).click();
        await page.getByRole('option', { name: t('search.ask.tryKafka') }).waitFor();
        expect(await findingsIn(page)).toEqual([]);

        await page.keyboard.type('kafka');
        await page.keyboard.press('Enter');
        await page.getByText(answer).waitFor();
        expect(await findingsIn(page)).toEqual([]);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
        expect(errors).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the policy', () => {
  it('refuses a script that carries no nonce, and reports it', async () => {
    const context = await watchedContext();
    const page = await context.newPage();
    await page.route(`${base}/`, async (route) => {
      const response = await route.fetch();
      const body = (await response.text()).replace(
        '</head>',
        '<script>window.ranWithoutNonce = true;</script></head>'
      );
      await route.fulfill({ response, body });
    });
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });

      expect(await page.evaluate(() => window.ranWithoutNonce)).toBeUndefined();
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual(['script-src-elem inline']);
    } finally {
      await context.close();
    }
  });
});

describe('the logo', () => {
  it('is named in the head, and every file of it is served', async () => {
    const context = await watchedContext({ locale: 'en', colorScheme: 'light' });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });

      const head = await page.evaluate(() => ({
        icons: [...document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]')].map(
          (link) => ({
            rel: link.getAttribute('rel'),
            type: link.getAttribute('type'),
            sizes: link.getAttribute('sizes'),
            href: link.getAttribute('href') ?? '',
          })
        ),
      }));
      expect(head.icons.map(({ rel, type, sizes }) => `${rel} ${type} ${sizes}`)).toEqual([
        'icon image/x-icon 48x48',
        'icon image/svg+xml any',
        'apple-touch-icon image/png 180x180',
      ]);
      const files = [
        ...head.icons.map(({ href, type }) => [href, type ?? ''] as const),
        ['/opengraph-image.png', 'image/png'] as const,
        ['/logo/email.png', 'image/png'] as const,
      ];
      for (const [href, type] of files) {
        const response = await fetch(new URL(href, base));
        expect(`${href} ${response.status} ${response.headers.get('content-type')}`).toBe(
          `${href} 200 ${type}`
        );
      }
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

const shared = visits
  .filter((visit) => visit.status === 200)
  .flatMap((visit) => locales.map((locale) => ({ ...visit, locale })));

const openGraphLocales = { en: 'en_GB', es: 'es_ES', eu: 'eu_ES' } as const;

describe('the share preview', () => {
  it.each(shared)(
    'of $path in $locale names its own address and draws its own 1200 × 630 picture',
    async ({ path, locale }) => {
      const context = await watchedContext({ locale, colorScheme: 'light' });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, path)}`, { waitUntil: 'domcontentloaded' });

        const tags = await page.evaluate(() => {
          const named = (selector: string) =>
            [...document.querySelectorAll(selector)].map(
              (tag) => tag.getAttribute('content') ?? tag.getAttribute('href') ?? ''
            );
          return {
            canonical: named('link[rel="canonical"]'),
            url: named('meta[property="og:url"]'),
            locale: named('meta[property="og:locale"]'),
            images: named('meta[property="og:image"]'),
            card: named('meta[name="twitter:card"]'),
          };
        });
        const address = new URL(addressIn(locale, path), base).href;
        expect(tags.canonical.map((href) => new URL(href).href)).toEqual([address]);
        expect(tags.url.map((href) => new URL(href).href)).toEqual([address]);
        expect(tags.locale).toEqual([openGraphLocales[locale]]);
        expect(tags.card).toEqual(['summary_large_image']);
        const own = `${base}/${locale}${path === '/' ? '' : path}/opengraph-image/share?`;
        expect(tags.images.map((image) => image.startsWith(own))).toEqual([true]);
        const response = await fetch(tags.images[0] ?? '');
        expect(response.status).toBe(200);
        expect(response.headers.get('content-type')).toBe('image/png');
        const png = await pngOf(response);
        expect(png.signature).toEqual(pngSignature);
        expect([png.width, png.height]).toEqual([1200, 630]);
        expect(png.bytes).toBeLessThan(600 * 1024);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the sitemap', () => {
  it('lists every page in every language, each answering by itself, and robots.txt points to it', async () => {
    const sitemap = await fetch(`${base}/sitemap.xml`);
    expect(sitemap.status).toBe(200);
    expect(sitemap.headers.get('content-type')).toBe('application/xml');
    const xml = await sitemap.text();
    const addresses = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => match[1] ?? '');

    expect(addresses).toHaveLength(shared.length);
    for (const address of addresses) {
      const response = await fetch(address, { redirect: 'manual' });
      expect(`${address} ${response.status}`).toBe(`${address} 200`);
    }
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="eu" href="${base}/eu/contact" />`);
    expect(xml).toContain(
      `<xhtml:link rel="alternate" hreflang="x-default" href="${base}/contact" />`
    );
    const robots = await fetch(`${base}/robots.txt`);
    expect(robots.status).toBe(200);
    const rules = await robots.text();
    expect(rules).toContain('Disallow: /api/');
    expect(rules).toContain(`Sitemap: ${base}/sitemap.xml`);
  });
});

describe('the language selector', () => {
  it('turns the page Spanish, under the policy', async () => {
    const context = await watchedContext({ locale: 'en', colorScheme: 'dark' });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });

      const t = textsIn('en');
      await page
        .getByRole('button', { name: `${t('language.label')} ${t('language.en')}` })
        .click();
      const menu = page.getByRole('menu', { name: t('language.label') });
      await menu.waitFor();
      await page.waitForFunction(() => document.getAnimations().length === 0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map(
          (violation) =>
            `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
        )
      ).toEqual([]);
      expect(
        await menu.getByRole('menuitem', { name: t('language.en') }).getAttribute('aria-current')
      ).toBe('page');

      await menu.getByRole('menuitem', { name: t('language.es') }).click();
      await page.waitForURL(`${base}/es`);
      expect(await page.getAttribute('html', 'lang')).toBe('es');

      const es = textsIn('es');
      await page
        .getByRole('button', { name: `${es('language.label')} ${es('language.es')}` })
        .waitFor();
      expect(await context.cookies()).toEqual([]);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it('sits at the end of the top bar on a phone, as an icon, and turns the page English', async () => {
    const context = await watchedContext({
      locale: 'es',
      colorScheme: 'light',
      viewport: { width: 390, height: 844 },
    });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/es`, { waitUntil: 'networkidle' });

      const es = textsIn('es');
      const selector = page.getByRole('button', {
        name: `${es('language.label')} ${es('language.es')}`,
      });
      const home = page.getByRole('link', { name: es('cv.name') });
      const own = await selector.boundingBox();
      const start = await home.boundingBox();
      if (own === null || start === null) {
        throw new Error('the top bar lacks the selector or the link to the start page');
      }
      expect(Math.abs(own.y + own.height / 2 - (start.y + start.height / 2))).toBeLessThan(1);
      expect(start.x + start.width).toBeLessThanOrEqual(own.x);
      expect(own.x + own.width).toBeLessThanOrEqual(390);
      expect(await page.locator('.ds-language-selector__current').isVisible()).toBe(false);

      await selector.click();
      const menu = page.getByRole('menu', { name: es('language.label') });
      await menu.getByRole('menuitem', { name: es('language.en') }).click();
      await page.waitForURL(`${base}/`);
      expect(await page.getAttribute('html', 'lang')).toBe('en');
      const t = textsIn('en');
      await page
        .getByRole('button', { name: `${t('language.label')} ${t('language.en')}` })
        .waitFor();
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('the language in the address', () => {
  it('stays English for a Spanish browser, and drops the English prefix', async () => {
    const context = await watchedContext({ locale: 'es', colorScheme: 'light' });
    const page = await context.newPage();
    try {
      const start = await page.goto(`${base}/`, { waitUntil: 'networkidle' });

      expect(start?.request().redirectedFrom()).toBeNull();
      expect(page.url()).toBe(`${base}/`);
      expect(await page.getAttribute('html', 'lang')).toBe('en');

      await page.goto(`${base}/en`, { waitUntil: 'networkidle' });

      expect(page.url()).toBe(`${base}/`);
      expect(await page.getAttribute('html', 'lang')).toBe('en');
      expect(await context.cookies()).toEqual([]);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('browser monitoring', () => {
  it("sends Faro's telemetry to the app's own address, naming the app, without the query", async () => {
    const context = await watchedContext();
    const posts: string[] = [];
    await context.route(`${base}/rum`, async (route) => {
      posts.push(route.request().postData() ?? '');
      await route.fulfill({ status: 204 });
    });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/?email=ada%40example.com`, { waitUntil: 'networkidle' });
      const deadline = Date.now() + 10_000;
      while (posts.length === 0 && Date.now() < deadline) {
        await page.waitForTimeout(100);
      }

      const sent = posts.join('\n');
      expect(sent).toContain('"name":"cv-web"');
      expect(sent).toContain('"environment":"test"');
      expect(sent).not.toContain('ada');
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('the photo', () => {
  it('sits before the name at 32 px, which a screen reader skips, and the server sends it', async () => {
    const context = await watchedContext({ locale: 'en', colorScheme: 'dark' });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      const t = textsIn('en');
      const home = page.getByRole('link', { name: t('cv.name'), exact: true });
      const photo = home.locator('img');
      expect(
        await photo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)
      ).toBe(true);
      expect(await photo.getAttribute('alt')).toBe('');
      const box = await home.locator('.ds-avatar').boundingBox();
      expect([box?.width, box?.height]).toEqual([32, 32]);
      const response = await fetch(`${base}/photo`);
      expect(`${response.status} ${response.headers.get('content-type')}`).toBe(
        '200 image/svg+xml'
      );
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('the PDF', () => {
  it.each(locales)(
    'is served in %s as the file the build printed, which keeps every rule',
    async (locale) => {
      const response = await fetch(`${base}${addressIn(locale, '/zigor-lopez-cv.pdf')}`);
      expect(`${response.status} ${response.headers.get('content-type')}`).toBe(
        '200 application/pdf'
      );
      const served = new Uint8Array(await response.arrayBuffer());
      expect(Buffer.from(served).equals(await readFile(pdfFileOf(folder, locale)))).toBe(true);
      expect(brokenRules(await readPdf(served), cvIn(locale), locale)).toEqual([]);
    }
  );

  it.each(locales)(
    'downloads from the button in the hero in %s, under the policy',
    async (locale) => {
      const context = await watchedContext({ locale });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, '/')}`);
        const buttons = page.getByRole('link', { name: textsIn(locale)('cv.download') });
        expect(await buttons.count()).toBe(2);
        const [download] = await Promise.all([
          page.waitForEvent('download'),
          buttons.first().click(),
        ]);
        expect(download.suggestedFilename()).toBe(pdfName);
        expect(download.url()).toBe(`${base}${addressIn(locale, '/zigor-lopez-cv.pdf')}`);
        expect(
          Buffer.from(await readFile(await download.path())).equals(
            await readFile(pdfFileOf(folder, locale))
          )
        ).toBe(true);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the look', () => {
  it.each(schemes)(
    'wears the colours of the CV, not those of the template, in %s',
    async (scheme) => {
      const context = await watchedContext({ locale: 'en', colorScheme: scheme });
      const page = await context.newPage();
      try {
        await page.goto(`${base}/`, { waitUntil: 'networkidle' });
        const look = await page.evaluate(() => {
          const root = document.documentElement;
          const accent = () => {
            const probe = document.createElement('span');
            probe.style.setProperty('color', 'var(--ds-color-accent-solid)');
            document.body.append(probe);
            const colour = getComputedStyle(probe).color;
            probe.remove();
            return colour;
          };
          const product = root.getAttribute('data-product');
          const latest = document.querySelector('.ds-timeline__item');
          const ring = latest ? getComputedStyle(latest, '::before').backgroundColor : '';
          const cv = accent();
          root.removeAttribute('data-product');
          const template = accent();
          if (product !== null) root.setAttribute('data-product', product);
          return { product, ring, cv, template };
        });
        expect(look.product).toBe('cv');
        expect(look.ring).toBe(look.cv);
        expect(look.cv).not.toBe(look.template);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the profile markup', () => {
  it.each(locales)(
    'names the person and the work in %s, with no photo and no contact detail',
    async (locale) => {
      const context = await watchedContext({ locale, colorScheme: 'light' });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, '/')}`, { waitUntil: 'networkidle' });
        const t = textsIn(locale);
        expect(await page.title()).toBe(t('app.title'));
        expect(await page.getAttribute('meta[name="description"]', 'content')).toBe(
          t('app.description')
        );
        const markup = JSON.parse(
          (await page.locator('script[type="application/ld+json"]').textContent()) ?? 'null'
        );
        expect(markup).toEqual({
          '@context': 'https://schema.org',
          '@type': 'ProfilePage',
          mainEntity: {
            '@type': 'Person',
            name: t('cv.name'),
            jobTitle: 'Product engineer',
            description: t('cv.summary'),
            sameAs: [
              'https://github.com/zigordev',
              'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239',
            ],
          },
        });
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the top bar', () => {
  it.each(locales)(
    'keeps its parts apart and inside the window at every width from 320 to 1440 px, in %s',
    async (locale) => {
      const context = await watchedContext({
        locale,
        colorScheme: 'light',
        viewport: { width: 1440, height: 800 },
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, '/')}`, { waitUntil: 'networkidle' });
        const faults: string[] = [];
        const linksAt: Record<number, number> = {};
        for (let width = 320; width <= 1440; width += 1) {
          await page.setViewportSize({ width, height: 800 });
          const found = await page.evaluate((width) => {
            const parts = [
              ...document.querySelectorAll(
                '.ds-top-bar__start a, .ds-header-nav__link, .ds-language-selector__trigger'
              ),
            ]
              .map((part) => ({
                name: part.textContent?.trim() || part.className,
                box: part.getBoundingClientRect(),
              }))
              .filter(({ box }) => box.width > 0 && box.height > 0);
            const links = [...document.querySelectorAll('.ds-header-nav__link')].filter(
              (link) => link.getBoundingClientRect().width > 0
            ).length;
            for (const [index, { name, box }] of parts.entries()) {
              if (box.left < -0.5 || box.right > width + 0.5) {
                return { links, fault: `${name} leaves the window` };
              }
              for (const other of parts.slice(index + 1)) {
                const apart =
                  box.right <= other.box.left + 0.5 ||
                  other.box.right <= box.left + 0.5 ||
                  box.bottom <= other.box.top + 0.5 ||
                  other.box.bottom <= box.top + 0.5;
                if (!apart) {
                  return { links, fault: `${name} overlaps ${other.name}` };
                }
              }
            }
            const bar = document.querySelector('.ds-top-bar');
            if (bar !== null && bar.scrollWidth > bar.clientWidth) {
              return { links, fault: 'the bar scrolls sideways' };
            }
            return { links, fault: '' };
          }, width);
          if (found.fault !== '') {
            faults.push(`${width} px: ${found.fault}`);
          }
          if (width === 899 || width === 900) {
            linksAt[width] = found.links;
          }
        }
        expect(faults).toEqual([]);
        expect(linksAt).toEqual({ 899: 0, 900: 4 });
      } finally {
        await context.close();
      }
    },
    180_000
  );
});
