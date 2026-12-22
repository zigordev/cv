import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { setupIn, startingWith, Targets } from '../../../test/search.tsx';
import { textsIn } from '../../../test/texts.ts';
import { CvSearch } from './cv-search.client.tsx';

const calls = vi.hoisted(() => ({ recordInteraction: vi.fn(), push: vi.fn() }));

vi.mock('@zigordev/rum', () => ({ recordInteraction: calls.recordInteraction }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: calls.push }) }));

beforeEach(async () => {
  await page.viewport(1280, 800);
});

afterEach(() => {
  cleanup();
  calls.recordInteraction.mockReset();
  calls.push.mockReset();
  window.history.replaceState(null, '', window.location.pathname + window.location.search);
  window.scrollTo(0, 0);
});

describe('the search of the CV', () => {
  it('offers the parts to go to while nothing is typed', async () => {
    const t = textsIn('en');
    await render(<CvSearch {...setupIn('en')} />);

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));

    await expect.element(page.getByText(t('search.goTo'))).toBeVisible();
    await expect.element(page.getByRole('option', { name: t('cv.nav.contact') })).toBeVisible();
  });

  it('finds the words in each part, marks them, and jumps to the one chosen', async () => {
    const t = textsIn('en');
    await render(
      <>
        <CvSearch {...setupIn('en')} />
        <Targets />
      </>
    );

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await userEvent.keyboard('kafka');

    const project = page.getByRole('option', {
      name: startingWith(t('cv.projects.notifications.title')),
    });
    await expect.element(project).toBeVisible();
    await expect.element(page.getByText(t('cv.projects.title'), { exact: true })).toBeVisible();
    await expect.element(page.getByText(t('cv.skills.title'), { exact: true })).toBeVisible();
    await expect
      .element(page.getByText(t('cv.experience.title'), { exact: true }))
      .not.toBeInTheDocument();
    expect(project.element().querySelector('mark')?.textContent).toBe('Kafka');

    await userEvent.click(project);

    await expect.poll(() => document.activeElement?.id).toBe('projects-notifications');
    expect(window.location.hash).toBe('#projects-notifications');
    expect(window.scrollY).toBeGreaterThan(0);
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.result_chosen', {
      kind: 'projects',
    });
    expect(calls.push).not.toHaveBeenCalled();
    await expect.element(page.getByRole('combobox', { name: t('search.label') })).toHaveValue('');
  });

  it('says when nothing matches', async () => {
    const t = textsIn('es');
    await render(<CvSearch {...setupIn('es')} />, 'es');

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await userEvent.keyboard('zzzz');

    await expect.element(page.getByText(t('search.empty'))).toBeVisible();
  });

  it('goes to the part on the home page when this page does not hold it', async () => {
    const t = textsIn('eu');
    await render(<CvSearch {...setupIn('eu')} />, 'eu');

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await userEvent.click(page.getByRole('option', { name: t('cv.nav.experience') }));

    await expect.poll(() => calls.push.mock.calls).toEqual([['/eu#experience']]);
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.result_chosen', {
      kind: 'section',
    });
  });
});
