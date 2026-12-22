import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { textsIn } from '../../../test/texts.ts';
import type { Locale } from '../../i18n/locales.ts';
import { Languages } from './language-selector.client.tsx';

const route = vi.hoisted(() => ({ pathname: '/', search: new URLSearchParams() }));

vi.mock('../../i18n/navigation.ts', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  usePathname: () => route.pathname,
  useSearchParams: () => route.search,
}));

afterEach(() => {
  cleanup();
  route.pathname = '/';
  route.search = new URLSearchParams();
});

function propsIn(locale: Locale) {
  const t = textsIn(locale);
  return {
    locale,
    label: t('language.label'),
    names: { en: t('language.en'), es: t('language.es'), eu: t('language.eu') },
  };
}

async function open(locale: Locale) {
  const t = textsIn(locale);
  await userEvent.click(
    page.getByRole('button', { name: `${t('language.label')} ${t(`language.${locale}`)}` })
  );
  const menu = page.getByRole('menu', { name: t('language.label') });
  await expect.element(menu).toBeVisible();
  await expect.element(menu).toHaveFocus();
  return menu;
}

function followedLinks() {
  const followed: string[] = [];
  const stay = (event: MouseEvent) => {
    const link = event.target instanceof Element ? event.target.closest('a') : null;
    if (link !== null) {
      followed.push(link.getAttribute('href') ?? '');
      event.preventDefault();
    }
  };
  document.addEventListener('click', stay);
  return { followed, stop: () => document.removeEventListener('click', stay) };
}

describe('the language selector', () => {
  it('links each language to the same page in that language, with what the address asks for', async () => {
    route.pathname = '/page';
    route.search = new URLSearchParams({ q: '1' });
    const t = textsIn('en');
    await render(<Languages {...propsIn('en')} />);

    const menu = await open('en');

    const english = menu.getByRole('menuitem', { name: t('language.en') });
    await expect.element(english).toHaveAttribute('href', '/page?q=1');
    await expect.element(english).toHaveAttribute('aria-current', 'page');
    const spanish = menu.getByRole('menuitem', { name: t('language.es') });
    await expect.element(spanish).toHaveAttribute('href', '/es/page?q=1');
    await expect.element(spanish).toHaveAttribute('hreflang', 'es');
    await expect.element(spanish).not.toHaveAttribute('aria-current');
    await expect.element(spanish.getByText(t('language.es'))).toHaveAttribute('lang', 'es');
    const basque = menu.getByRole('menuitem', { name: t('language.eu') });
    await expect.element(basque).toHaveAttribute('href', '/eu/page?q=1');
    await expect.element(basque).toHaveAttribute('hreflang', 'eu');
    await expect.element(basque.getByText(t('language.eu'))).toHaveAttribute('lang', 'eu');

    const links = followedLinks();
    await userEvent.click(spanish);
    links.stop();

    expect(links.followed).toEqual(['/es/page?q=1']);
    await expect.element(menu).not.toBeInTheDocument();
  });

  it('speaks Spanish on the Spanish start page, and goes back to English from the keyboard', async () => {
    const t = textsIn('es');
    await render(<Languages {...propsIn('es')} />, 'es');

    const menu = await open('es');

    await expect
      .element(menu.getByRole('menuitem', { name: t('language.es') }))
      .toHaveAttribute('href', '/es');
    await expect
      .element(menu.getByRole('menuitem', { name: t('language.es') }))
      .toHaveAttribute('aria-current', 'page');
    const links = followedLinks();
    await userEvent.keyboard('{Home}{Enter}');
    links.stop();

    expect(links.followed).toEqual(['/']);
  });
});
