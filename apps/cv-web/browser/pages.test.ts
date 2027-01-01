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
  { path: '/projects/toolkit', status: 200 },
  { path: '/projects/notifications', status: 200 },
  { path: '/projects/design-system', status: 200 },
  { path: '/projects/cv', status: 200 },
  { path: '/no-such-page', status: 404 },
  { path: '/projects/no-such-project', status: 404 },
];

const locales = ['en', 'es'] as const;
const projects = ['platform', 'toolkit', 'notifications', 'design-system', 'cv'] as const;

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

async function findingsIn(page: Page, part: string): Promise<string[]> {
  const { violations } = await new AxeBuilder({ page }).include(part).analyze();
  return violations.map(
    (violation) =>
      `${violation.id}: ${violation.nodes.map((node) => node.target.join(' ')).join(', ')}`
  );
}

describe('Ask in the top bar', () => {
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
              { label: t('cv.projects.title'), path: addressIn(locale, '/projects/notifications') },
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
        expect(await findingsIn(page, '.ds-search-bar__popup')).toEqual([]);

        await page.keyboard.type('kafka');
        await page.keyboard.press('Enter');
        await page.getByText(answer).waitFor();
        expect(await findingsIn(page, '.ds-search-bar__popup')).toEqual([]);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
        expect(errors).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );

  it('keeps the page still while a person types and while the bar has the focus, answers beside the part being read, and its source leads to its own part', async () => {
    const t = textsIn('en');
    const answer = 'Kafka carries the emails of the notifications service.';
    const context = await watchedContext({
      locale: 'en',
      reducedMotion: 'reduce',
      viewport: { width: 1280, height: 800 },
    });
    await context.route(`${base}/api/v1/questions`, (route) =>
      route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          outcome: 'answered',
          answer,
          sources: [{ label: 'Kafka', path: '/#projects-notifications' }],
        }),
      })
    );
    const page = await context.newPage();
    const topOf = (part: string) =>
      page.locator(part).evaluate((element) => element.getBoundingClientRect().top);
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      await page.locator('#skills').evaluate((section) => section.scrollIntoView());
      const reading = await topOf('#skills');
      const field = await page
        .getByRole('combobox', { name: t('search.label') })
        .evaluate((input) => input.getBoundingClientRect().toJSON() as DOMRect);
      await page.mouse.click(field.left + field.width / 2, field.top + field.height / 2);
      await page.getByRole('option', { name: t('search.ask.tryKafka') }).waitFor();
      await page.keyboard.type('Where has Kafka been used?');
      expect(await topOf('#skills')).toBe(reading);
      await page.keyboard.press('Enter');
      await page.getByText(answer).waitFor();
      expect(await topOf('#skills')).toBe(reading);
      const [bar, popup] = await page.evaluate(() =>
        ['.ds-app-shell__top', '.ds-search-bar__popup'].map(
          (part) => document.querySelector(part)?.getBoundingClientRect().toJSON() as DOMRect
        )
      );
      expect(bar?.top).toBe(0);
      expect(popup?.bottom).toBeGreaterThan(bar?.bottom ?? 0);
      expect(popup?.bottom).toBeLessThanOrEqual(800);

      await page.getByRole('link', { name: 'Kafka' }).click();
      await page.waitForFunction(() => document.activeElement?.id === 'projects-notifications');
      expect(page.url()).toBe(`${base}/#projects-notifications`);
      expect(await topOf('#projects-notifications')).toBeGreaterThanOrEqual(bar?.bottom ?? 0);

      const followed = await topOf('#projects-notifications');
      await page
        .getByRole('banner')
        .getByRole('link', { name: 'Zigor López' })
        .evaluate((name) => (name as HTMLElement).focus({ preventScroll: true }));
      for (const _ of ['the field', 'its button', 'the PDF', 'the contact page']) {
        await page.keyboard.press('Tab');
        expect(await topOf('#projects-notifications')).toBe(followed);
      }
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it.each(schemes)(
    'opens over the contact page on a phone in %s, with no axe finding, and Escape goes back',
    async (scheme) => {
      const t = textsIn('en');
      const context = await watchedContext({
        locale: 'en',
        colorScheme: scheme,
        reducedMotion: 'reduce',
        viewport: { width: 390, height: 844 },
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}/contact`, { waitUntil: 'networkidle' });
        const field = page.getByRole('button', { name: t('search.ask.shortPlaceholder') });
        await field.click();
        const sheet = page.getByRole('dialog', { name: t('search.label') });
        await sheet.getByRole('option', { name: t('search.ask.tryKafka') }).waitFor();
        await page.waitForFunction(() => document.getAnimations().length === 0);
        expect(await findingsIn(page, '[role="dialog"]')).toEqual([]);

        await page.keyboard.press('Escape');
        await sheet.waitFor({ state: 'hidden' });
        expect(await field.evaluate((button) => button === document.activeElement)).toBe(true);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the menu on a phone', () => {
  it.each(schemes)(
    'holds the actions and the profiles with no axe finding in %s, and closes on "Contact", also where that link leads nowhere else',
    async (scheme) => {
      const t = textsIn('en');
      const context = await watchedContext({
        locale: 'en',
        colorScheme: scheme,
        reducedMotion: 'reduce',
        viewport: { width: 390, height: 844 },
      });
      const page = await context.newPage();
      const menu = page.getByRole('button', { name: t('cv.nav.menu') });
      const sheet = page.getByRole('dialog', { name: t('cv.name') });
      try {
        await page.goto(`${base}/`, { waitUntil: 'networkidle' });
        await menu.click();
        await sheet.waitFor();
        await page.waitForFunction(() => document.getAnimations().length === 0);
        const links = await sheet
          .getByRole('link')
          .evaluateAll((found) =>
            found.map((link) => link.getAttribute('aria-label') ?? link.textContent)
          );
        expect(links).toEqual([
          t('cv.download'),
          t('cv.contact.title'),
          `GitHub ${t('app.newTab')}`,
          `LinkedIn ${t('app.newTab')}`,
        ]);
        expect(await findingsIn(page, '[role="dialog"]')).toEqual([]);

        await sheet.getByRole('link', { name: t('cv.contact.title') }).click();
        await sheet.waitFor({ state: 'hidden' });
        await page.waitForURL(`${base}/contact`);
        await menu.click();
        await sheet.getByRole('link', { name: t('cv.contact.title') }).click();
        await sheet.waitFor({ state: 'hidden' });
        expect(page.url()).toBe(`${base}/contact`);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the name in the top bar', () => {
  it('leads home from another page, and back to the top on the home page', async () => {
    const t = textsIn('en');
    const context = await watchedContext({
      locale: 'en',
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    const name = page.getByRole('link', { name: t('cv.name'), exact: true });
    try {
      await page.goto(`${base}/contact`, { waitUntil: 'networkidle' });
      await name.click();
      await page.waitForURL(`${base}/`);
      await page.locator('#skills').evaluate((section) => section.scrollIntoView());
      expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);

      await name.click();
      await page.waitForFunction(() => window.scrollY === 0);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('the way back above the title', () => {
  it.each([
    { path: '/contact', locale: 'en', width: 1280 },
    { path: '/contact', locale: 'es', width: 390 },
    { path: '/privacy', locale: 'es', width: 1280 },
    { path: '/privacy', locale: 'en', width: 390 },
  ] as const)(
    'leads from $path in $locale to the CV at $width px, from the place where the page of a project has its own',
    async ({ path, locale, width }) => {
      const t = textsIn(locale);
      const context = await watchedContext({ locale, viewport: { width, height: 800 } });
      const page = await context.newPage();
      const crumbs = page.getByRole('navigation', { name: t('app.breadcrumbs') });
      try {
        await page.goto(`${base}${addressIn(locale, '/projects/platform')}`, {
          waitUntil: 'networkidle',
        });
        const place = await crumbs.boundingBox();
        await page.goto(`${base}${addressIn(locale, path)}`, { waitUntil: 'networkidle' });
        const own = await crumbs.boundingBox();
        const title = await page.getByRole('heading', { level: 1 }).boundingBox();
        expect([own?.x, own?.y]).toEqual([place?.x, place?.y]);
        expect((own?.y ?? 0) + (own?.height ?? 0)).toBeLessThan(title?.y ?? 0);

        await crumbs.getByRole('link', { name: t('app.home') }).click();
        await page.waitForURL(`${base}${addressIn(locale, '/')}`);
        await page.getByRole('heading', { level: 1, name: t('cv.name') }).waitFor();
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

describe('the drawing of the projects', () => {
  it.each(schemes)(
    'fills the chosen layer, and keeps every other one and its logo in ink, in %s',
    async (colorScheme) => {
      const context = await watchedContext({ locale: 'en', colorScheme, reducedMotion: 'reduce' });
      const page = await context.newPage();
      try {
        await page.goto(`${base}/`, { waitUntil: 'networkidle' });
        const { layers, accent, onAccent, ink, ground } = await page.evaluate(() => {
          const colorOf = (token: string) => {
            const probe = document.createElement('span');
            probe.style.setProperty('color', `var(--ds-${token})`);
            document.body.append(probe);
            const color = getComputedStyle(probe).color;
            probe.remove();
            return color;
          };
          const colorsOf = (layer: Element, part: string) => [
            ...new Set(
              [...layer.querySelectorAll(part)].map((drawn) => getComputedStyle(drawn).fill)
            ),
          ];
          return {
            layers: [...document.querySelectorAll('nav[aria-label="Projects"] a')].map((layer) => ({
              name: layer.getAttribute('aria-label') ?? '',
              chosen: layer.getAttribute('aria-current') === 'true',
              face: colorsOf(layer, '.ds-layer-stack__top'),
              drawn: colorsOf(layer, ':is(.ds-layer-stack__name, .ds-layer-stack__logo)'),
            })),
            accent: colorOf('color-accent-solid'),
            onAccent: colorOf('color-accent-on'),
            ink: colorOf('color-fg-default'),
            ground: colorOf('color-bg-page'),
          };
        });

        expect(layers).toHaveLength(7);
        expect(layers.filter(({ chosen }) => chosen).map(({ name }) => name)).toEqual([
          'Platform, Shared infrastructure',
        ]);
        for (const { name, chosen, face, drawn } of layers) {
          expect({ face, drawn }, name).toEqual(
            chosen ? { face: [accent], drawn: [onAccent] } : { face: [ground], drawn: [ink] }
          );
        }
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );

  it.each(locales.flatMap((locale) => [1280, 390].map((width) => ({ locale, width }))))(
    'keeps every name on its own layer, in $locale at $width px',
    async ({ locale, width }) => {
      const context = await watchedContext({
        locale,
        reducedMotion: 'reduce',
        viewport: { width, height: 844 },
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, '/')}`, { waitUntil: 'networkidle' });
        const names = await page.locator('nav > svg[role="presentation"] a').evaluateAll((layers) =>
          layers.flatMap((layer) => {
            const face = layer.querySelectorAll('path')[1];
            return [...layer.querySelectorAll('text')]
              .filter((text) => text.checkVisibility())
              .map((text) => {
                const { left, right, top, bottom } = DOMRect.fromRect(text.getBBox());
                const toFace = face
                  ?.getScreenCTM()
                  ?.inverse()
                  .multiply(text.getScreenCTM() ?? undefined);
                const corners = [
                  [left, top],
                  [right, top],
                  [left, bottom],
                  [right, bottom],
                ].map(([x, y]) => new DOMPoint(x, y).matrixTransform(toFace));
                return {
                  name: text.textContent,
                  stays: corners.every((corner) => face?.isPointInFill(corner)),
                };
              });
          })
        );

        expect(names.length).toBeGreaterThanOrEqual(7);
        expect(names.filter(({ stays }) => !stays)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );

  it('lets the pressed layer travel to the middle, opens its page, and shows it chosen on the way back', async () => {
    const context = await watchedContext({
      locale: 'en',
      reducedMotion: 'no-preference',
      viewport: { width: 1280, height: 800 },
    });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      const name = page.locator('nav[aria-label="Projects"] text', { hasText: /^Notifications$/ });
      const words = await name.boundingBox();
      await page.mouse.click(
        (words?.x ?? 0) + (words?.width ?? 0) / 2,
        (words?.y ?? 0) + (words?.height ?? 0) / 2
      );
      await page.locator('nav[aria-label="Projects"] svg[data-leaving]').waitFor();
      await page.waitForURL(`${base}/projects/notifications`);
      await page.getByRole('heading', { level: 1, name: 'Notifications' }).waitFor();

      await page.goBack();
      await page
        .getByRole('link', { name: 'Notifications, Shared service' })
        .and(page.locator('[aria-current="true"]'))
        .waitFor();
      await page.getByRole('link', { name: 'How it works: Notifications' }).waitFor();
      expect(await page.locator('[data-leaving]').count()).toBe(0);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it.each(projects)(
    'opens the page of %s where its layer is pressed, with the pointer left where it is',
    async (id) => {
      const context = await watchedContext({
        locale: 'en',
        reducedMotion: 'no-preference',
        viewport: { width: 1280, height: 800 },
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}/`, { waitUntil: 'networkidle' });
        await page.waitForFunction(() => document.getAnimations().length === 0);
        const top = page
          .locator(`nav[aria-label="Projects"] a[href="/projects/${id}"] path`)
          .nth(1);
        const face = await top.boundingBox();
        const [x, y] = [
          (face?.x ?? 0) + (face?.width ?? 0) / 2,
          (face?.y ?? 0) + (face?.height ?? 0) * 0.9,
        ];
        await page.mouse.move(x, y, { steps: 3 });
        await page
          .locator(`nav[aria-label="Projects"] a[href="/projects/${id}"][aria-current="true"]`)
          .waitFor();
        await page.waitForFunction(() => document.getAnimations().length === 0);
        await page.mouse.click(x, y);
        await page.waitForURL(/\/projects\//);

        expect(page.url()).toBe(`${base}/projects/${id}`);
      } finally {
        await context.close();
      }
    }
  );

  it('only chooses a layer at the first tap on a phone, and opens it at the second', async () => {
    const context = await watchedContext({
      locale: 'es',
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/es`, { waitUntil: 'networkidle' });
      const drawing = page.getByRole('navigation', { name: 'Proyectos' });
      await drawing.scrollIntoViewIfNeeded();
      const words = await drawing.locator('text', { hasText: /^Toolkit$/ }).boundingBox();
      const tap = () =>
        page.touchscreen.tap(
          (words?.x ?? 0) + (words?.width ?? 0) / 2,
          (words?.y ?? 0) + (words?.height ?? 0) / 2
        );
      await tap();
      await drawing.locator('a[aria-current="true"][aria-label^="Toolkit,"]').waitFor();
      expect(page.url()).toBe(`${base}/es`);

      await tap();
      await page.waitForURL(`${base}/es/projects/toolkit`);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });
});

describe('the drawing of a project', () => {
  it.each(locales.flatMap((locale) => projects.map((id) => ({ locale, id }))))(
    'holds each name to its tile or its place, and runs no arrow through the name of a place, for $id in $locale',
    async ({ locale, id }) => {
      const context = await watchedContext({
        locale,
        reducedMotion: 'reduce',
        viewport: { width: 1280, height: 900 },
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, `/projects/${id}`)}`, {
          waitUntil: 'networkidle',
        });
        const flows = page.locator('main fieldset button');
        for (const flow of await flows.all()) {
          await flow.click();
          const { arrows, crossed, outside } = await page
            .locator('main .ds-open-layer__drawing')
            .evaluate((drawing) => {
              const places = [...drawing.querySelectorAll<SVGTextElement>('.ds-open-layer__sign')];
              const grounds = [...drawing.querySelectorAll('.ds-open-layer__ground')];
              const pieces = [...drawing.querySelectorAll('.ds-open-layer__name')];
              const tiles = [...drawing.querySelectorAll('.ds-open-layer__piece-top')];
              const lines = [...drawing.querySelectorAll<SVGPathElement>('.ds-open-layer__line')];
              const leaves = (name: Element, room: Element | undefined) => {
                const words = name.getBoundingClientRect();
                const around = room?.getBoundingClientRect() ?? new DOMRect();
                return (
                  words.left < around.left ||
                  words.right > around.right ||
                  words.top < around.top ||
                  words.bottom > around.bottom
                );
              };
              const runsThrough = (line: SVGPathElement, name: SVGTextElement) => {
                const { left, right, top, bottom } = DOMRect.fromRect(name.getBBox());
                const toName = name
                  .getScreenCTM()
                  ?.inverse()
                  .multiply(line.getScreenCTM() ?? undefined);
                const steps = Math.ceil(line.getTotalLength() / 2);
                return Array.from({ length: steps + 1 }, (_, step) =>
                  line.getPointAtLength(step * 2).matrixTransform(toName)
                ).some(({ x, y }) => x > left && x < right && y > top && y < bottom);
              };
              return {
                arrows: lines.length,
                crossed: lines.flatMap((line) =>
                  places.filter((name) => runsThrough(line, name)).map((name) => name.textContent)
                ),
                outside: [
                  ...pieces.filter((name, index) => leaves(name, tiles[index])),
                  ...places.filter((name, index) => leaves(name, grounds[index])),
                ].map((name) => name.textContent),
              };
            });

          const words = (await flow.textContent()) ?? '';
          expect(arrows).toBeGreaterThan(0);
          expect(crossed, words).toEqual([]);
          expect(outside, words).toEqual([]);
        }
      } finally {
        await context.close();
      }
    }
  );

  it.each(locales)(
    'keeps the title clear of the buttons, from the first width at which the drawing shows, in %s',
    async (locale) => {
      const context = await watchedContext({ locale, reducedMotion: 'reduce' });
      const page = await context.newPage();
      try {
        for (const id of projects) {
          await page.goto(`${base}${addressIn(locale, `/projects/${id}`)}`, {
            waitUntil: 'networkidle',
          });
          for (const width of [957, 960, 1280]) {
            await page.setViewportSize({ width, height: 900 });
            expect(await page.locator('main .ds-open-layer__drawing').isVisible()).toBe(true);
            const meets = await page.locator('main .ds-open-layer').evaluate((layer) => {
              const words = document.createRange();
              words.selectNodeContents(layer.querySelector('h1') ?? layer);
              const title = words.getBoundingClientRect();
              const buttons = layer.querySelector('fieldset')?.getBoundingClientRect();
              return (
                buttons === undefined ||
                (title.right > buttons.left &&
                  title.left < buttons.right &&
                  title.bottom > buttons.top &&
                  title.top < buttons.bottom)
              );
            });

            expect(meets, `${id} at ${width} px`).toBe(false);
          }
        }
      } finally {
        await context.close();
      }
    }
  );
});

describe('a printed page', () => {
  it('shows every flow of a project, one after the other, each with its steps', async () => {
    const context = await watchedContext({ locale: 'es', reducedMotion: 'no-preference' });
    const page = await context.newPage();
    const t = textsIn('es');
    try {
      await page.goto(`${base}/es/projects/design-system`, { waitUntil: 'networkidle' });
      await page.emulateMedia({ media: 'print' });

      const headings = await page.locator('main :is(h2, h3)').evaluateAll((all) =>
        all
          .map((heading) => ({
            words: heading.textContent ?? '',
            isTitle: heading.tagName === 'H2',
            box: heading.getBoundingClientRect(),
          }))
          .filter(({ box }) => box.height > 0)
          .toSorted((a, b) => a.box.top - b.box.top)
          .map(({ words, isTitle }) => (isTitle ? words : words.replace(/^(\d+).*/, '$1')))
      );

      expect(headings).toEqual([
        t('projectPage.designSystem.colour.title'),
        ...['1', '2', '3', '4', '5'],
        t('projectPage.designSystem.component.title'),
        ...['1', '2', '3', '4', '5', '6'],
        t('projectPage.designSystem.logo.title'),
        ...['1', '2', '3', '4'],
        t('projectPage.choices'),
      ]);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it('shows the words of every project, not only of the chosen one', async () => {
    const context = await watchedContext({ locale: 'en' });
    const page = await context.newPage();
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      const words = page.locator('main article[id^="projects-"]').filter({ visible: true });
      expect(await words.count()).toBe(1);

      await page.emulateMedia({ media: 'print' });

      expect(await words.count()).toBe(7);
    } finally {
      await context.close();
    }
  });
});

describe('the contact form before the scripts of its page have arrived', () => {
  const typed = {
    name: 'Ane Etxeberria',
    email: 'ane@example.org',
    message: 'I pressed before the page was ready.',
  };

  async function pressEarly(page: Page, status: number) {
    const t = textsIn('en');
    const sent: unknown[] = [];
    const scripts = Promise.withResolvers<void>();
    await page.route(/\/_next\/static\/.*\.js/, async (route) => {
      await scripts.promise;
      await route.continue();
    });
    await page.route(`${base}/api/v1/contact-messages`, async (route) => {
      sent.push(route.request().postDataJSON());
      await route.fulfill({ status, contentType: 'application/json', body: '{}' });
    });
    await page.goto(`${base}/contact`, { waitUntil: 'commit' });
    for (const name of ['name', 'email', 'message'] as const) {
      await page.getByLabel(t(`contact.${name}`), { exact: true }).fill(typed[name]);
    }
    const button = page.getByRole('button', { name: t('contact.send') });
    await button.click();
    await button.click();
    expect(sent).toEqual([]);
    scripts.resolve();
    return sent;
  }

  it('sends the message once when they arrive, however often the visitor pressed, and puts nothing in the address', async () => {
    const t = textsIn('en');
    const context = await watchedContext({ locale: 'en' });
    const page = await context.newPage();
    try {
      const sent = await pressEarly(page, 202);
      await page.getByRole('status').getByText(t('contact.sentTitle')).waitFor();
      expect(sent).toEqual([{ ...typed, website: '', language: 'en' }]);
      expect(page.url()).toBe(`${base}/contact`);
      expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it('keeps what the visitor typed when that message cannot go', async () => {
    const t = textsIn('en');
    const context = await watchedContext({ locale: 'en' });
    const page = await context.newPage();
    try {
      const sent = await pressEarly(page, 500);
      await page.getByRole('alert').getByText(t('contact.failed')).waitFor();
      expect(sent).toHaveLength(1);
      for (const name of ['name', 'email', 'message'] as const) {
        expect(await page.getByLabel(t(`contact.${name}`), { exact: true }).inputValue()).toBe(
          typed[name]
        );
      }
      expect(page.url()).toBe(`${base}/contact`);
    } finally {
      await context.close();
    }
  });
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

describe('a link to GitHub or LinkedIn', () => {
  it('opens in a new tab and leaves the CV open, from the top bar and from the page of a project', async () => {
    const t = textsIn('es');
    const context = await watchedContext({ locale: 'es', viewport: { width: 1280, height: 900 } });
    await context.route(/^https:\/\/(?:github|www\.linkedin)\.com\//, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<title>Elsewhere</title>' })
    );
    const page = await context.newPage();
    const github = 'https://github.com/zigordev';
    const linkedin = 'https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239';
    try {
      for (const [path, part, address] of [
        ['/es', '.ds-top-bar', github],
        ['/es', '.ds-top-bar', linkedin],
        ['/es/projects/platform', 'main', `${github}/platform`],
      ] as const) {
        await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
        const link = page
          .locator(`${part} a[href="${address}"]`)
          .and(page.getByRole('link', { name: t('app.newTab') }));
        const [opened] = await Promise.all([context.waitForEvent('page'), link.click()]);
        await opened.waitForLoadState();
        expect(opened.url()).toBe(address);
        expect(await opened.evaluate(() => window.opener)).toBeNull();
        expect(page.url()).toBe(`${base}${path}`);
        await opened.close();
      }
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

const openGraphLocales = { en: 'en_GB', es: 'es_ES' } as const;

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
    expect(xml).toContain(`<xhtml:link rel="alternate" hreflang="es" href="${base}/es/contact" />`);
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

  it('sits in the menu on a phone, with its name, and turns the page English', async () => {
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
      expect(await selector.count()).toBe(0);
      await page.getByRole('button', { name: es('cv.nav.menu') }).click();
      const sheet = page.getByRole('dialog', { name: es('cv.name') });
      await sheet.getByText(es('language.es'), { exact: true }).waitFor();

      await selector.click();
      const menu = page.getByRole('menu', { name: es('language.label') });
      await menu.getByRole('menuitem', { name: es('language.en') }).click();
      await page.waitForURL(`${base}/`);
      expect(await page.getAttribute('html', 'lang')).toBe('en');
      expect(await page.getByRole('dialog').count()).toBe(0);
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

  it.each([
    ['/eu', '/'],
    ['/eu/contact', '/contact'],
    ['/eu/projects/cv', '/projects/cv'],
    ['/eu/zigor-lopez-cv.pdf', '/zigor-lopez-cv.pdf'],
  ])('leads %s, where a Basque page was, to %s for good', async (old, now) => {
    const response = await fetch(`${base}${old}`, { redirect: 'manual' });

    expect(response.status).toBe(308);
    expect(response.headers.get('location')).toBe(now);
  });

  it.each(['/eu/%2Fexample.org', '/eu/%5Cexample.org', '/eu//example.org'])(
    'keeps a visitor of %s on this site',
    async (odd) => {
      const response = await fetch(`${base}${odd}`, { redirect: 'manual' });

      expect(new URL(response.headers.get('location') ?? '', `${base}${odd}`).origin).toBe(base);
    }
  );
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

describe('the initials', () => {
  it('stand for the name at 32 px, which a screen reader skips, while no photo is set or asked for', async () => {
    const context = await watchedContext({ locale: 'en', colorScheme: 'dark' });
    const page = await context.newPage();
    const asked: string[] = [];
    page.on('request', (request) => asked.push(new URL(request.url()).pathname));
    try {
      await page.goto(`${base}/`, { waitUntil: 'networkidle' });
      const t = textsIn('en');
      const home = page.getByRole('link', { name: t('cv.name'), exact: true });
      const avatar = home.locator('.ds-avatar');
      expect(await avatar.getAttribute('aria-hidden')).toBe('true');
      expect(await avatar.locator('[data-initials]').getAttribute('data-initials')).toBe('ZL');
      expect(await avatar.locator('img').count()).toBe(0);
      const box = await avatar.boundingBox();
      expect([box?.width, box?.height]).toEqual([32, 32]);
      expect(asked).toContain('/');
      expect(asked).not.toContain('/photo');
      expect((await fetch(`${base}/photo`)).status).toBe(404);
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

  it.each(locales)('downloads from the top bar in %s, under the policy', async (locale) => {
    const context = await watchedContext({ locale });
    const page = await context.newPage();
    try {
      await page.goto(`${base}${addressIn(locale, '/')}`);
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('banner')
          .getByRole('link', { name: textsIn(locale)('cv.download') })
          .click(),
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
  });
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
          const [, top] = document.querySelectorAll('a[aria-current="true"] path');
          const solid = top === undefined ? '' : getComputedStyle(top).fill;
          const cv = accent();
          root.removeAttribute('data-product');
          const template = accent();
          if (product !== null) root.setAttribute('data-product', product);
          return { product, solid, cv, template };
        });
        expect(look.product).toBe('cv');
        expect(look.solid).toBe(look.cv);
        expect(look.cv).not.toBe(look.template);
        expect(await page.evaluate(() => window.blockedByPolicy)).toEqual([]);
      } finally {
        await context.close();
      }
    }
  );
});

function looksThatOutliveATap(): string[] {
  const forAMouse = '(hover: hover)';
  const looks: { selector: string; style: string; when: string }[] = [];
  const read = (rules: CSSRuleList, when: string) => {
    for (const rule of rules) {
      if (rule instanceof CSSStyleRule) {
        for (const selector of rule.selectorText.split(/, (?![^(]*\))/)) {
          looks.push({ selector, style: rule.style.cssText, when });
        }
      } else if (rule instanceof CSSGroupingRule) {
        read(rule.cssRules, rule instanceof CSSMediaRule ? `${when} ${rule.conditionText}` : when);
      }
    }
  };
  for (const { cssRules } of document.styleSheets) {
    read(cssRules, '');
  }
  return looks
    .filter(({ selector }) => selector.includes(':hover'))
    .filter(
      ({ selector, style, when }) =>
        !(
          when.includes(forAMouse) &&
          looks.some(
            (pressed) =>
              pressed.selector === selector.replaceAll(':hover', ':active') &&
              pressed.style === style &&
              pressed.when === when.replace(` ${forAMouse}`, '')
          )
        )
    )
    .map(({ selector }) => selector);
}

describe('the look of a part under a mouse', () => {
  it('shows under a finger too while it presses, and goes away after the tap, on every page', async () => {
    const context = await watchedContext({ locale: 'en' });
    try {
      const found = await Promise.all(
        visits.map(async ({ path }) => {
          const page = await context.newPage();
          await page.goto(`${base}${path}`, { waitUntil: 'networkidle' });
          return page.evaluate(looksThatOutliveATap);
        })
      );
      expect([...new Set(found.flat())]).toEqual([]);
    } finally {
      await context.close();
    }
  });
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
            description: t('cv.hero.label'),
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
  it.each(locales.flatMap((locale) => [false, true].map((touch) => ({ locale, touch }))))(
    'keeps its parts apart and on the screen, its initials on the edge of the page, offers no action twice and cuts no word of Ask, at every width from 320 to 1440 px, in $locale with touch $touch',
    async ({ locale, touch }) => {
      const t = textsIn(locale);
      const context = await watchedContext({
        locale,
        colorScheme: 'light',
        viewport: { width: 1440, height: 800 },
        hasTouch: touch,
        isMobile: touch,
      });
      const page = await context.newPage();
      try {
        await page.goto(`${base}${addressIn(locale, '/')}`, { waitUntil: 'networkidle' });
        expect(await page.evaluate(() => matchMedia('(pointer: coarse)').matches)).toBe(touch);
        const faults: string[] = [];
        const linksFrom: Record<number, string[]> = {};
        let last = '';
        for (let width = 320; width <= 1440; width += 1) {
          await page.setViewportSize({ width, height: 800 });
          const { links, fault } = await page.evaluate((width) => {
            const parts = [
              ...document.querySelectorAll(
                '.ds-top-bar :is(a, button:not(.ds-search-bar__ask), .ds-search-bar__input-group)'
              ),
            ]
              .map((part) => {
                const label = part.getAttribute('aria-label') ?? part.textContent?.trim();
                const words = [...part.querySelectorAll('span')].find(
                  (span) => span.textContent === label
                );
                const isIcon =
                  part.hasAttribute('data-icon-only') || words?.getBoundingClientRect().width === 0;
                return {
                  name: isIcon ? `(${label})` : `${label}`,
                  isLink: part.matches('a:not(.ds-top-bar__start a)'),
                  box: part.getBoundingClientRect(),
                };
              })
              .filter(({ box }) => box.width > 0 && box.height > 0);
            const links = parts.filter(({ isLink }) => isLink).map(({ name }) => name);
            for (const [index, { name, box }] of parts.entries()) {
              if (box.left < 3.5 || box.right > width - 3.5) {
                return { links, fault: `${name} leaves the bar` };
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
            const [initials = 0, edge = 0] = ['.ds-avatar', '#projects h2'].map(
              (part) => document.querySelector(part)?.getBoundingClientRect().left
            );
            if (Math.abs(initials - edge) > 0.5) {
              return { links, fault: 'the initials leave the edge of the page' };
            }
            const bar = document.querySelector('.ds-top-bar');
            if (bar !== null && bar.scrollWidth > bar.clientWidth) {
              return { links, fault: 'the bar scrolls sideways' };
            }
            const button = document.querySelector('.ds-search-bar__ask');
            if (button !== null && button.scrollWidth > button.clientWidth) {
              return { links, fault: `${button.textContent} is cut` };
            }
            const field = document.querySelector<HTMLInputElement>('.ds-search-bar__input');
            const pen = document.createElement('canvas').getContext('2d');
            if (field !== null && field.clientWidth > 0 && pen !== null) {
              pen.font = getComputedStyle(field).font;
              if (pen.measureText(field.placeholder).width > field.clientWidth) {
                return { links, fault: `${field.placeholder} is cut` };
              }
            }
            return { links, fault: '' };
          }, width);
          if (fault !== '') {
            faults.push(`${width} px: ${fault}`);
          }
          if (links.join() !== last) {
            last = links.join();
            linksFrom[width] = links;
          }
        }
        expect(faults).toEqual([]);
        const [download, contact] = [t('cv.download'), t('cv.contact.title')];
        const profiles = ['GitHub', 'LinkedIn'].map((name) => `(${name} ${t('app.newTab')})`);
        expect(linksFrom).toEqual({
          360: [`(${download})`, `(${contact})`],
          600: [`(${download})`, `(${contact})`, ...profiles],
          960: [download, contact, ...profiles],
        });
      } finally {
        await context.close();
      }
    },
    180_000
  );
});
