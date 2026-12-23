import '@zigordev/ui/ui.css';
import type { Place } from '@zigordev/ui';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { setupIn, startingWith, Targets } from '../../../test/search.tsx';
import { textsIn } from '../../../test/texts.ts';
import { BottomBar, watchedSections } from './bottom-bar.client.tsx';

const calls = vi.hoisted(() => ({ recordInteraction: vi.fn(), push: vi.fn() }));

vi.mock('@zigordev/rum', () => ({ recordInteraction: calls.recordInteraction }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: calls.push }) }));

function placesIn(home: string): Place[] {
  const t = textsIn('en');
  return [
    { href: `${home}#experience`, label: t('cv.nav.experience'), icon: 'briefcase' },
    { href: `${home}#projects`, label: t('cv.nav.projects'), icon: 'layers' },
    { href: `${home}#contact`, label: t('cv.nav.contact'), icon: 'mail' },
  ];
}

function Sections() {
  return (
    <>
      {watchedSections.map((id) => (
        <section key={id} id={id} style={{ blockSize: '1600px' }} />
      ))}
    </>
  );
}

beforeEach(async () => {
  await page.viewport(390, 800);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  calls.recordInteraction.mockReset();
  calls.push.mockReset();
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
});

describe('the bottom bar', () => {
  it('marks the part being read, and none while the hero or an unlisted part shows', async () => {
    const t = textsIn('en');
    await render(
      <>
        <div style={{ blockSize: '1200px' }} />
        <Sections />
        <BottomBar label={t('cv.nav.label')} places={placesIn('/')} search={setupIn('en')} />
      </>
    );
    const nav = page.getByRole('navigation', { name: t('cv.nav.label') });
    const projects = nav.getByRole('link', { name: t('cv.nav.projects') });
    await expect.element(projects).toHaveAttribute('href', '/#projects');
    await expect.element(projects).not.toHaveAttribute('aria-current');

    document.getElementById('projects')?.scrollIntoView();
    await expect.element(projects).toHaveAttribute('aria-current', 'location');
    await expect
      .element(nav.getByRole('link', { name: t('cv.nav.experience') }))
      .not.toHaveAttribute('aria-current');

    document.getElementById('skills')?.scrollIntoView();
    await expect.element(projects).not.toHaveAttribute('aria-current');

    document.getElementById('contact')?.scrollIntoView();
    await expect
      .element(nav.getByRole('link', { name: t('cv.nav.contact') }))
      .toHaveAttribute('aria-current', 'location');
  });

  it('opens the search in a sheet from Search, and jumps to the part chosen there', async () => {
    const t = textsIn('en');
    await render(
      <>
        <BottomBar label={t('cv.nav.label')} places={placesIn('/')} search={setupIn('en')} />
        <Targets />
      </>
    );

    await userEvent.click(page.getByRole('button', { name: t('search.button') }));
    const sheet = page.getByRole('dialog');
    await expect.element(sheet).toBeVisible();
    await expect.element(sheet.getByRole('combobox')).toHaveFocus();
    await userEvent.keyboard('fastify');
    await userEvent.click(
      sheet.getByRole('option', { name: startingWith(t('cv.projects.notifications.title')) })
    );

    await expect.element(sheet).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement?.id).toBe('projects-notifications');
    expect(window.location.hash).toBe('#projects-notifications');
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.result_chosen', {
      kind: 'projects',
    });
  });

  it('closes the sheet with Escape and leaves the page where it was', async () => {
    const t = textsIn('en');
    await render(
      <BottomBar label={t('cv.nav.label')} places={placesIn('/')} search={setupIn('en')} />
    );

    await userEvent.click(page.getByRole('button', { name: t('search.button') }));
    await expect.element(page.getByRole('dialog')).toBeVisible();
    await userEvent.keyboard('{Escape}');

    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    expect(window.location.hash).toBe('');
    expect(calls.recordInteraction).not.toHaveBeenCalled();
  });

  it('asks in the sheet, keeps the answer there, and jumps to a part it cites', async () => {
    const t = textsIn('en');
    const answer = 'Kafka carries the emails of the notifications service.';
    vi.stubGlobal('fetch', async () =>
      Response.json({
        outcome: 'answered',
        answer,
        sources: [
          { label: t('cv.projects.notifications.title'), path: '/#projects-notifications' },
        ],
      })
    );
    await render(
      <>
        <BottomBar label={t('cv.nav.label')} places={placesIn('/')} search={setupIn('en', true)} />
        <Targets />
      </>
    );

    await userEvent.click(page.getByRole('button', { name: t('search.button') }));
    const sheet = page.getByRole('dialog');
    await userEvent.click(sheet.getByRole('option', { name: t('search.ask.tryKafka') }));

    await expect.element(sheet.getByText(answer)).toBeVisible();
    await userEvent.click(sheet.getByRole('link', { name: t('cv.projects.notifications.title') }));

    await expect.element(sheet).not.toBeInTheDocument();
    await expect.poll(() => document.activeElement?.id).toBe('projects-notifications');
    expect(window.location.hash).toBe('#projects-notifications');
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.question_asked', {
      outcome: 'answered',
    });
  });
});
