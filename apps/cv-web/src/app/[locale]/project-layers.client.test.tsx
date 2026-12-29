import '@zigordev/ui/ui.css';
import { act } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { layers } from '../../../test/layers.ts';
import { followed, router } from '../../../test/navigation.tsx';
import { cleanup, render } from '../../../test/render.tsx';
import { type ProjectLayer, ProjectLayers } from './project-layers.client.tsx';
import { SystemProvider } from './system.client.tsx';

vi.mock(
  '../../i18n/navigation.ts',
  async () => (await import('../../../test/navigation.tsx')).navigation
);

const told: readonly ProjectLayer[] = layers.map((layer) => ({
  ...layer,
  live: layer.href !== undefined,
  status: layer.href === undefined ? 'Planned' : 'Live',
  description: `What ${layer.name} does.`,
  stack: 'TypeScript',
}));

async function show(): Promise<void> {
  await render(
    <SystemProvider first="base">
      <ProjectLayers title="Projects" lede="All of them." how="How it works" layers={told} />
    </SystemProvider>
  );
}

function said(name: string) {
  return page.getByText(`What ${name} does.`);
}

function goTo(hash: string): void {
  act(() => {
    window.history.replaceState(null, '', hash);
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
}

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  cleanup();
  router.push.mockClear();
  router.prefetch.mockClear();
  followed.mockClear();
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
});

describe('the projects on the home page', () => {
  it('says what the chosen layer is, and what another is once it is chosen', async () => {
    await show();
    await expect.element(said('Base')).toBeVisible();
    await expect.element(said('Service')).not.toBeVisible();

    await userEvent.tab();
    await userEvent.tab();

    await expect.element(said('Service')).toBeVisible();
    await expect.element(said('Base')).not.toBeVisible();
    await expect
      .element(page.getByRole('link', { name: 'How it works: Service' }))
      .toHaveAttribute('href', '/projects/service');
  });

  it('starts at the layer that the address names, and follows the address after that', async () => {
    window.history.replaceState(null, '', '#projects-service');
    await show();
    await expect.element(said('Service')).toBeVisible();

    goTo('#projects-idea');
    await expect.element(said('Idea')).toBeVisible();
    expect(page.getByRole('link', { name: /^How it works/ }).elements()).toEqual([]);

    goTo('#experience-dehn');
    goTo('#projects-nothing');
    await expect.element(said('Idea')).toBeVisible();
  });

  it('lets the layer travel first on a computer, then opens its page', async () => {
    await show();

    await userEvent.click(page.getByRole('link', { name: 'How it works: Base' }));

    expect(router.prefetch).toHaveBeenCalledExactlyOnceWith('/projects/base', { kind: 'full' });
    expect(document.querySelectorAll('[data-leaving]')).toHaveLength(3);
    await expect.poll(() => router.push.mock.calls).toEqual([['/projects/base']]);
    expect(followed).not.toHaveBeenCalled();
  });

  it('opens the page at once on a phone', async () => {
    await page.viewport(390, 844);
    await show();

    await userEvent.click(page.getByRole('link', { name: 'How it works: Base' }));

    expect(followed).toHaveBeenCalledExactlyOnceWith('/projects/base');
    expect(document.querySelectorAll('[data-leaving]')).toHaveLength(0);
    expect(router.push).not.toHaveBeenCalled();
  });

  it('leaves a press with a key held to the browser', async () => {
    await show();

    await userEvent.click(page.getByRole('link', { name: 'How it works: Base' }), {
      modifiers: ['Meta'],
    });

    expect(followed).toHaveBeenCalledExactlyOnceWith('/projects/base');
    expect(document.querySelectorAll('[data-leaving]')).toHaveLength(0);
  });
});
