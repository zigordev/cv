import { randomInt } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { type Browser, chromium, type Page } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { readPdf } from '../print/read.ts';
import { cvIn } from '../src/print/document.ts';
import { pdfName } from '../src/print/file.ts';
import { brokenRules } from '../src/print/rules.ts';
import { startingWith } from '../test/ask.tsx';
import { textsIn } from '../test/texts.ts';

declare global {
  interface Window {
    speed: Speed;
  }
}

interface Speed {
  lcp: number;
  cls: number;
  inp: number;
}

interface Shift extends PerformanceEntry {
  readonly value: number;
  readonly hadRecentInput: boolean;
}

interface Interaction extends PerformanceEntry {
  readonly interactionId: number;
}

const site = new URL(process.env.JOURNEY_URL ?? 'http://cv.localhost');
const budget: Speed = { lcp: 2500, cls: 0.1, inp: 200 };
const en = textsIn('en');
const es = textsIn('es');

let browser: Browser | undefined;

function watchSpeed(): void {
  window.speed = { lcp: 0, cls: 0, inp: 0 };
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      window.speed.lcp = entry.startTime;
    }
  }).observe({ type: 'largest-contentful-paint', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as Shift[]) {
      if (!entry.hadRecentInput) {
        window.speed.cls += entry.value;
      }
    }
  }).observe({ type: 'layout-shift', buffered: true });
  new PerformanceObserver((list) => {
    for (const entry of list.getEntries() as Interaction[]) {
      if (entry.interactionId > 0) {
        window.speed.inp = Math.max(window.speed.inp, entry.duration);
      }
    }
  }).observe({ type: 'event', buffered: true, durationThreshold: 16 } as PerformanceObserverInit);
}

async function speedOf(page: Page): Promise<Speed> {
  return page.evaluate(() => ({ ...window.speed }));
}

async function answers(): Promise<void> {
  const answer = await fetch(site).catch(() => undefined);
  if (!answer?.ok) {
    throw new Error(`Nothing answers at ${site.origin}. Start the containers first: pnpm local:up`);
  }
}

beforeAll(async () => {
  await answers();
  browser = await chromium.launch();
});

afterAll(async () => {
  await browser?.close();
});

const eu = textsIn('eu');

async function chooseLanguage(
  page: Page,
  t: typeof en,
  current: string,
  next: string,
  path: string
): Promise<void> {
  await page.getByRole('button', { name: `${t('language.label')} ${current}` }).click();
  const menu = page.getByRole('menu', { name: t('language.label') });
  await menu.waitFor();
  await menu.getByRole('menuitem', { name: next }).click();
  await page.waitForURL(new URL(path, site).href);
  await page.reload();
}

describe('the journey', () => {
  it('opens the CV, goes to a section from the top bar, types in Ask, turns the page Spanish and Basque, within the speed budget', async () => {
    const context = await (browser as Browser).newContext({
      locale: 'en',
      viewport: { width: 1280, height: 800 },
    });
    await context.addInitScript(watchSpeed);
    const page = await context.newPage();
    const speeds: Record<string, Speed> = {};
    try {
      await page.goto(new URL('/', site).href);
      await page.getByRole('heading', { level: 1, name: en('cv.hero.title') }).waitFor();
      await page
        .getByRole('navigation', { name: en('cv.nav.label') })
        .getByRole('link', { name: en('cv.nav.projects') })
        .click();
      await page.waitForURL(new URL('/#projects', site).href);
      await page.locator('a[href="/#projects"][aria-current="location"]').waitFor();
      expect(await page.evaluate(() => document.activeElement?.id)).toBe('projects');
      await page
        .getByRole('banner')
        .getByRole('button', { name: en('search.ask.button'), exact: true })
        .click();
      const ask = page.getByRole('dialog', { name: en('search.label') });
      await ask.getByRole('option', { name: en('search.ask.tryKafka') }).waitFor();
      await ask.locator('input:focus').waitFor();
      await page.keyboard.type('kafka');
      const row = startingWith(en('search.ask.row', { question: 'kafka' }));
      await ask.getByRole('option', { name: row }).waitFor();
      await page.keyboard.press('Escape');
      await ask.waitFor({ state: 'hidden' });
      speeds['/'] = await speedOf(page);
      await chooseLanguage(page, en, en('language.en'), en('language.es'), '/es');
      await page.getByRole('heading', { level: 1, name: es('cv.hero.title') }).waitFor();
      speeds['/es'] = await speedOf(page);
      await chooseLanguage(page, es, es('language.es'), es('language.eu'), '/eu');
      await page.getByRole('heading', { level: 1, name: eu('cv.hero.title') }).waitFor();
      speeds['/eu'] = await speedOf(page);
    } catch (error) {
      process.stdout.write(`${page.url()} showed:\n${await page.locator('body').ariaSnapshot()}\n`);
      throw error;
    } finally {
      await context.close();
    }
    for (const [path, speed] of Object.entries(speeds)) {
      process.stdout.write(
        `${path}: LCP ${Math.round(speed.lcp)} ms, CLS ${speed.cls.toFixed(3)}, INP ${Math.round(speed.inp)} ms\n`
      );
      expect.soft(speed.lcp, `LCP of ${path} in ms`).toBeLessThanOrEqual(budget.lcp);
      expect.soft(speed.cls, `CLS of ${path}`).toBeLessThanOrEqual(budget.cls);
      expect.soft(speed.inp, `INP of ${path} in ms`).toBeLessThanOrEqual(budget.inp);
    }
    expect(Object.keys(speeds)).toEqual(['/', '/es', '/eu']);
  });

  it('downloads the CV from the top bar in Basque: the PDF the image printed, which keeps every rule', async () => {
    const context = await (browser as Browser).newContext({ locale: 'eu' });
    const page = await context.newPage();
    try {
      await page.goto(new URL('/eu', site).href);
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page
          .getByRole('banner')
          .getByRole('link', { name: eu('cv.download') })
          .click(),
      ]);
      expect(download.suggestedFilename()).toBe(pdfName);
      expect(download.url()).toBe(new URL('/eu/zigor-lopez-cv.pdf', site).href);
      const pdf = await readPdf(await readFile(await download.path()));
      expect(brokenRules(pdf, cvIn('eu'), 'eu')).toEqual([]);
    } finally {
      await context.close();
    }
  });

  it('leads from the Spanish CV to the contact page, and sends a message that the API takes', async () => {
    const context = await (browser as Browser).newContext({ locale: 'es' });
    await context.setExtraHTTPHeaders({
      'cf-connecting-ip': `2001:db8::${randomInt(0x10000).toString(16)}`,
    });
    const page = await context.newPage();
    try {
      await page.goto(new URL('/es', site).href);
      await page
        .getByRole('banner')
        .getByRole('link', { name: es('cv.contact.title') })
        .click();
      await page.waitForURL(new URL('/es/contact', site).href);
      const trap = await page
        .locator('[aria-hidden="true"]', { has: page.locator('input[name="website"]') })
        .boundingBox();
      expect(trap?.width).toBeLessThanOrEqual(1);
      expect(trap?.height).toBeLessThanOrEqual(1);
      await page.getByLabel(es('contact.name'), { exact: true }).fill('Ane Etxeberria');
      await page.getByLabel(es('contact.email'), { exact: true }).fill('ane@example.org');
      await page
        .getByLabel(es('contact.message'), { exact: true })
        .fill('Kaixo! Este mensaje lo envía la prueba del recorrido.');
      const [answer] = await Promise.all([
        page.waitForResponse(
          (response) => new URL(response.url()).pathname === '/api/v1/contact-messages'
        ),
        page.getByRole('button', { name: es('contact.send') }).click(),
      ]);
      expect(answer.status()).toBe(202);
      await page.getByRole('status').getByText(es('contact.sentTitle')).waitFor();
    } catch (error) {
      process.stdout.write(`${page.url()} showed:\n${await page.locator('body').ariaSnapshot()}\n`);
      throw error;
    } finally {
      await context.close();
    }
  });

  it('opens a case study from its project, goes round them all by the next one, and back to the projects', async () => {
    const context = await (browser as Browser).newContext({ locale: 'en' });
    const page = await context.newPage();
    const studies = [
      { path: '/projects/platform', title: en('cv.projects.platform.title') },
      { path: '/projects/toolkit', title: en('cv.projects.toolkit.title') },
      { path: '/projects/notifications', title: en('cv.projects.notifications.title') },
      { path: '/projects/design-system', title: en('cv.projects.designSystem.title') },
      { path: '/projects/cv', title: en('cv.projects.cv.title') },
    ];
    try {
      await page.goto(new URL('/', site).href);
      await page.getByRole('link', { name: en('cv.projects.platform.title'), exact: true }).click();
      for (const [index, study] of studies.entries()) {
        const next = studies[(index + 1) % studies.length] ?? study;
        await page.waitForURL(new URL(study.path, site).href);
        await page.getByRole('heading', { level: 1, name: study.title }).waitFor();
        await page.getByRole('link', { name: next.title, exact: true }).click();
      }
      await page.waitForURL(new URL('/projects/platform', site).href);
      await page
        .getByRole('navigation', { name: en('caseStudy.breadcrumbs') })
        .getByRole('link', { name: en('cv.projects.title') })
        .click();
      await page.waitForURL(new URL('/#projects', site).href);
      await page.getByRole('heading', { level: 2, name: en('cv.projects.title') }).waitFor();
    } catch (error) {
      process.stdout.write(`${page.url()} showed:\n${await page.locator('body').ariaSnapshot()}\n`);
      throw error;
    } finally {
      await context.close();
    }
  });
});
