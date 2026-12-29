import '@zigordev/ui/ui.css';
import { act, type ComponentPropsWithRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { textsIn } from '../../../test/texts.ts';
import { homeOf, type Locale } from '../../i18n/locales.ts';
import { Languages } from './language-selector.client.tsx';
import { CvTopBar } from './top-bar.client.tsx';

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
  readonly askable?: boolean;
  readonly photo?: string;
}

function Site({ askable = true, photo }: SiteProps) {
  const t = textsIn('en');
  return (
    <>
      <div style={{ position: 'sticky', insetBlockStart: 0, zIndex: 2, background: 'Canvas' }}>
        <CvTopBar
          name={t('cv.name')}
          photo={photo}
          nav={{ menu: t('cv.nav.menu'), close: t('cv.nav.close') }}
          languages={
            <Languages
              locale="en"
              label={t('language.label')}
              names={{ en: t('language.en'), es: t('language.es') }}
            />
          }
          actions={<a href="#actions">Actions</a>}
          menuActions={<a href="#menu-actions">Actions of the menu</a>}
          profiles={<a href="#profiles">Profiles</a>}
          askable={askable}
        />
      </div>
      <div style={{ blockSize: '3000px' }} />
    </>
  );
}

function name() {
  return page.getByRole('link', { name: textsIn('en')('cv.name'), exact: true });
}

function nameInWords() {
  return page.getByText(textsIn('en')('cv.name'), { exact: true });
}

function askField() {
  return page.getByRole('combobox', { name: textsIn('en')('search.label') });
}

function askOnAPhone() {
  return page.getByRole('button', { name: textsIn('en')('search.ask.shortPlaceholder') });
}

function menuButton() {
  return page.getByRole('button', { name: textsIn('en')('cv.nav.menu') });
}

function menu() {
  return page.getByRole('dialog', { name: textsIn('en')('cv.name') });
}

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  cleanup();
  calls.recordInteraction.mockReset();
  calls.push.mockReset();
  route.pathname = '/';
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
});

describe('the name in the top bar', () => {
  it('starts with the initials, and with the photo once there is one', async () => {
    const drawn =
      'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"/>';
    const avatar = () => name().element().querySelector('.ds-avatar');
    await render(<Site />);
    expect(avatar()?.querySelector('[data-initials]')?.getAttribute('data-initials')).toBe('ZL');
    expect(avatar()?.querySelector('img')).toBeNull();
    cleanup();

    await render(<Site photo={drawn} />);

    await expect.poll(() => avatar()?.querySelector('img')?.naturalWidth).toBe(8);
    const box = avatar()?.getBoundingClientRect();
    expect([box?.width, box?.height]).toEqual([32, 32]);
  });

  it('goes to the top of the home page, and leaves another page where it is until it changes', async () => {
    await render(<Site />);
    window.scrollTo(0, 900);

    await userEvent.click(name());
    await expect.poll(() => window.scrollY).toBe(0);

    goTo('/contact');
    window.scrollTo(0, 900);
    await userEvent.click(name());
    expect(window.scrollY).toBe(900);
  });

  it('gives its room on a phone to Ask, keeps its words for a screen reader, and shows them without Ask', async () => {
    await render(<Site />);
    await expect.element(nameInWords()).toBeVisible();
    await page.viewport(599, 800);
    await expect.element(nameInWords()).not.toBeVisible();
    await expect.element(name()).toBeVisible();
    cleanup();

    await render(<Site askable={false} />);

    await expect.element(nameInWords()).toBeVisible();
  });
});

describe('the actions in the top bar', () => {
  function slotsOf(text: string): (string | undefined)[] {
    return page
      .getByRole('banner')
      .getByRole('link', { name: text, exact: true })
      .elements()
      .map((link) => link.closest('[class^="ds-top-bar__"]')?.className);
  }

  it('sit at its end with the profiles, before the menu without them on a phone, and only in the menu on the smallest', async () => {
    await page.viewport(600, 800);
    await render(<Site />);
    await expect.poll(() => slotsOf('Actions')).toEqual(['ds-top-bar__end']);
    expect(slotsOf('Profiles')).toEqual(['ds-top-bar__end']);
    expect(menuButton().elements()).toEqual([]);

    await page.viewport(599, 800);

    await expect.poll(() => slotsOf('Actions')).toEqual(['ds-top-bar__nav']);
    expect(slotsOf('Profiles')).toEqual([]);
    await expect.element(menuButton()).toBeVisible();

    await page.viewport(359, 800);

    await expect.poll(() => slotsOf('Actions')).toEqual([]);
    await userEvent.click(menuButton());
    await expect.element(menu().getByRole('link', { name: 'Actions of the menu' })).toBeVisible();
  });
});

describe('Ask in the top bar', () => {
  it('stays in reach at every place of every page, and is nowhere while cv-ask is off', async () => {
    const t = textsIn('en');
    await render(<Site />);
    window.scrollTo(0, 900);
    await userEvent.click(askField());
    await expect
      .element(page.getByRole('option', { name: t('search.ask.tryKafka') }))
      .toBeVisible();
    expect(window.scrollY).toBe(900);
    await userEvent.keyboard('{Escape}');

    goTo('/contact');
    await expect.element(askField()).toBeVisible();
    cleanup();

    await render(<Site askable={false} />);
    await expect.element(name()).toBeVisible();
    expect(askField().elements()).toEqual([]);
    await page.viewport(390, 844);
    await expect.element(menuButton()).toBeVisible();
    expect(askOnAPhone().elements()).toEqual([]);
  });

  it('opens over the page on a phone, and Escape gives the focus back to its field', async () => {
    const t = textsIn('en');
    await page.viewport(390, 844);
    await render(<Site />);

    await userEvent.click(askOnAPhone());
    const ask = page.getByRole('dialog', { name: t('search.label') });
    await expect.element(ask.getByRole('option', { name: t('search.ask.tryKafka') })).toBeVisible();
    await userEvent.keyboard('{Escape}');

    await expect.poll(() => ask.elements()).toHaveLength(0);
    await expect.element(askOnAPhone()).toHaveFocus();
  });
});

describe('the menu on a phone', () => {
  beforeEach(async () => {
    await page.viewport(390, 844);
  });

  it('holds the actions, the profiles and the languages, and stays open while one is chosen', async () => {
    const t = textsIn('en');
    await render(<Site />);

    await userEvent.click(menuButton());

    await expect
      .poll(() =>
        menu()
          .getByRole('link')
          .elements()
          .map((link) => link.textContent)
      )
      .toEqual(['Actions of the menu', 'Profiles']);
    await userEvent.click(
      menu().getByRole('button', { name: `${t('language.label')} ${t('language.en')}` })
    );
    await expect.element(page.getByRole('menuitem', { name: t('language.es') })).toBeVisible();
    expect(document.querySelectorAll('.ds-sheet:not([data-ending-style])')).toHaveLength(1);
  });

  it('closes on a link that is followed, and gives the focus back to its button', async () => {
    await render(<Site />);

    await userEvent.click(menuButton());
    await userEvent.click(menu().getByRole('link', { name: 'Actions of the menu' }));

    await expect.poll(() => menu().elements()).toHaveLength(0);
    await expect.element(menuButton()).toHaveFocus();
  });

  it('closes once the screen is wide enough for the whole bar', async () => {
    await render(<Site />);
    await userEvent.click(menuButton());
    await expect.element(menu()).toBeVisible();

    await page.viewport(844, 390);

    await expect.poll(() => menu().elements()).toHaveLength(0);
    await page.viewport(390, 844);
    await expect.element(menuButton()).toBeVisible();
    expect(menu().elements()).toHaveLength(0);
  });
});
