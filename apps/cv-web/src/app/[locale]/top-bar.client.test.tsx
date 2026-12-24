import '@zigordev/ui/ui.css';
import { act, type ComponentPropsWithRef, type ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { textsIn } from '../../../test/texts.ts';
import { homeOf, type Locale } from '../../i18n/locales.ts';
import { CvAsk } from './cv-ask.client.tsx';
import { Languages } from './language-selector.client.tsx';
import { CvTopBar, sections } from './top-bar.client.tsx';

const calls = vi.hoisted(() => ({ recordInteraction: vi.fn(), push: vi.fn() }));

const route = vi.hoisted(() => ({ pathname: '/', watchers: new Set<() => void>() }));

vi.mock('@zigordev/rum', () => ({ recordInteraction: calls.recordInteraction }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: calls.push }) }));

vi.mock('../../i18n/navigation.ts', async () => {
  const { useSyncExternalStore } = await import('react');
  return {
    Link: ({ href = '', onClick, ...props }: ComponentPropsWithRef<'a'>) => (
      <a
        {...props}
        href={href}
        onClick={(event) => {
          event.preventDefault();
          onClick?.(event);
        }}
      />
    ),
    getPathname: ({ locale }: { locale: Locale }) => homeOf(locale),
    usePathname: () =>
      useSyncExternalStore(
        (watch) => {
          route.watchers.add(watch);
          return () => route.watchers.delete(watch);
        },
        () => route.pathname
      ),
    useSearchParams: () => new URLSearchParams(),
  };
});

function goTo(pathname: string): void {
  act(() => {
    route.pathname = pathname;
    for (const watch of route.watchers) {
      watch();
    }
  });
}

interface SiteProps {
  readonly locale?: Locale;
  readonly askable?: boolean;
  readonly heights?: Partial<Record<(typeof sections)[number], number>>;
  readonly children?: ReactNode;
}

function Site({ locale = 'en', askable = true, heights = {}, children }: SiteProps) {
  const t = textsIn(locale);
  return (
    <>
      <div style={{ position: 'sticky', insetBlockStart: 0, zIndex: 2, background: 'Canvas' }}>
        <CvTopBar
          name={t('cv.name')}
          nav={{
            label: t('cv.nav.label'),
            experience: t('cv.nav.experience'),
            projects: t('cv.nav.projects'),
            skills: t('cv.nav.skills'),
            contact: t('cv.nav.contact'),
            menu: t('cv.nav.menu'),
            close: t('cv.nav.close'),
          }}
          links={(['experience', 'projects', 'skills', 'contact'] as const).map((id) => ({
            href: `#${id}`,
            label: t(`cv.nav.${id}`),
          }))}
          languages={
            <Languages
              locale={locale}
              label={t('language.label')}
              names={{ en: t('language.en'), es: t('language.es'), eu: t('language.eu') }}
            />
          }
          askable={askable}
        />
      </div>
      <div style={{ blockSize: '600px' }}>
        {askable ? (
          <div id="ask-bar">
            <CvAsk />
          </div>
        ) : null}
      </div>
      {sections.map((id) => (
        <section key={id} id={id} tabIndex={-1} style={{ blockSize: `${heights[id] ?? 900}px` }} />
      ))}
      {children}
    </>
  );
}

function links() {
  return page.getByRole('navigation', { name: textsIn('en')('cv.nav.label') });
}

async function expectMark(section: 'experience' | 'projects' | 'skills' | 'contact' | undefined) {
  const t = textsIn('en');
  await expect
    .poll(() =>
      [...document.querySelectorAll('[aria-current="location"]')].map((link) => link.textContent)
    )
    .toEqual(section === undefined ? [] : [t(`cv.nav.${section}`)]);
}

function bring(id: string): void {
  document.getElementById(id)?.scrollIntoView();
}

function askButton() {
  return page
    .getByRole('banner')
    .getByRole('button', { name: textsIn('en')('search.ask.button'), exact: true });
}

function menuButton() {
  return page.getByRole('button', { name: textsIn('en')('cv.nav.menu') });
}

function sheet() {
  return page.getByRole('dialog', { name: textsIn('en')('cv.name') });
}

function shown(element: Element): boolean {
  const { top, bottom } = element.getBoundingClientRect();
  return bottom > 0 && top < window.innerHeight;
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  calls.recordInteraction.mockReset();
  calls.push.mockReset();
  route.pathname = '/';
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
});

describe('the section mark of the top bar', () => {
  it('names the section being read, and none in the hero or in a section with no link', async () => {
    await render(<Site />);
    await expect.element(links().getByRole('link').first()).toBeVisible();
    await expectMark(undefined);

    bring('experience');
    await expectMark('experience');
    bring('skills');
    await expectMark('skills');
    bring('education');
    await expectMark(undefined);
    window.scrollTo(0, 0);
    await expectMark(undefined);
  });

  it('names Contact at the end of the page, where it never reaches the top', async () => {
    await render(<Site heights={{ languages: 200, contact: 200 }} />);

    window.scrollTo(0, document.documentElement.scrollHeight);

    await expectMark('contact');
  });

  it('names the section chosen when the page ends before it can reach the top', async () => {
    const t = textsIn('en');
    await render(<Site heights={{ skills: 150, education: 100, languages: 100, contact: 100 }} />);

    await userEvent.click(links().getByRole('link', { name: t('cv.nav.skills') }));
    await expectMark('skills');
    await expect.poll(() => document.activeElement?.id).toBe('skills');
    await userEvent.click(links().getByRole('link', { name: t('cv.nav.contact') }));
    await expectMark('contact');
    await expect.poll(() => document.activeElement?.id).toBe('contact');
  });

  it('starts again when another page gives way to the home page', async () => {
    await render(<Site />);
    bring('projects');
    await expectMark('projects');

    goTo('/contact');
    await expectMark(undefined);
    goTo('/');
    await expectMark('projects');
  });
});

describe('the name in the top bar', () => {
  it('goes to the top of the home page, and leaves another page where it is until it changes', async () => {
    await render(<Site />);
    const name = page.getByRole('link', { name: textsIn('en')('cv.name') });
    bring('projects');
    await expectMark('projects');

    await userEvent.click(name);
    await expect.poll(() => window.scrollY).toBe(0);
    await expectMark(undefined);

    goTo('/contact');
    bring('projects');
    const before = window.scrollY;
    await userEvent.click(name);
    expect(window.scrollY).toBe(before);
  });
});

describe('Ask in the top bar', () => {
  it('appears once the big Ask bar has scrolled away, and gives way when it is back', async () => {
    await render(<Site />);
    await expect.element(links().getByRole('link').first()).toBeVisible();
    const inTheBar = document.querySelector('.ds-top-bar__end button');
    expect(getComputedStyle(inTheBar ?? document.body).visibility).toBe('hidden');

    bring('projects');
    await expect.element(askButton()).toBeVisible();
    window.scrollTo(0, 0);
    await expect.poll(() => getComputedStyle(inTheBar ?? document.body).visibility).toBe('hidden');
  });

  it('is there from the start on every other page, and nowhere while cv-ask is off', async () => {
    route.pathname = '/contact';
    await render(<Site />);
    await expect
      .element(
        page.elementLocator(document.querySelector('.ds-top-bar__end button') ?? document.body)
      )
      .toBeVisible();
    cleanup();

    await render(<Site askable={false} />);
    await expect.element(links().getByRole('link').first()).toBeVisible();
    expect(askButton().elements()).toHaveLength(0);
  });

  it('opens Ask over the page, and Escape gives the focus back to its button', async () => {
    const t = textsIn('en');
    route.pathname = '/contact';
    await render(<Site />);

    await userEvent.click(askButton());
    const ask = page.getByRole('dialog', { name: t('search.label') });
    await expect.element(ask.getByRole('option', { name: t('search.ask.tryKafka') })).toBeVisible();
    await userEvent.keyboard('{Escape}');

    await expect.poll(() => ask.elements()).toHaveLength(0);
    await expect.element(askButton()).toHaveFocus();
  });
});

describe('the menu of a narrow screen', () => {
  beforeEach(async () => {
    await page.viewport(390, 844);
  });

  it('holds the four sections, marks the one being read, and the languages', async () => {
    const t = textsIn('en');
    await render(<Site />);
    bring('skills');

    await userEvent.click(menuButton());

    await expect
      .poll(() =>
        sheet()
          .getByRole('link')
          .elements()
          .map((link) => [link.textContent, link.getAttribute('aria-current')])
      )
      .toEqual([
        [t('cv.nav.experience'), null],
        [t('cv.nav.projects'), null],
        [t('cv.nav.skills'), 'location'],
        [t('cv.nav.contact'), null],
      ]);
    await userEvent.click(
      sheet().getByRole('button', { name: `${t('language.label')} ${t('language.en')}` })
    );
    await expect.element(page.getByRole('menuitem', { name: t('language.eu') })).toBeVisible();
  });

  it('closes on the section chosen, and leaves the reader there', async () => {
    const t = textsIn('en');
    await render(<Site />);

    await userEvent.click(menuButton());
    await userEvent.click(sheet().getByRole('link', { name: t('cv.nav.projects') }));

    await expect.poll(() => sheet().elements()).toHaveLength(0);
    await expect.poll(() => document.activeElement?.id).toBe('projects');
    expect(shown(document.getElementById('projects') as Element)).toBe(true);
    expect(window.location.hash).toBe('#projects');
  });

  it('keeps Ask beside the menu, once the big Ask bar has scrolled away', async () => {
    await render(<Site />);
    await expect.element(menuButton()).toBeVisible();
    const inTheBar = document.querySelector('.ds-top-bar__nav > button') as Element;
    expect(getComputedStyle(inTheBar).visibility).toBe('hidden');

    bring('projects');

    await expect.element(page.elementLocator(inTheBar)).toBeVisible();
    expect(askButton().elements()).toEqual([inTheBar]);
  });
});
