import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { startingWith, Targets } from '../../../test/ask.tsx';
import { cleanup, render as renderAlone } from '../../../test/render.tsx';
import { textsIn } from '../../../test/texts.ts';
import type { Locale } from '../../i18n/locales.ts';
import { CvAsk } from './cv-ask.client.tsx';
import { SystemProvider, useSystem } from './system.client.tsx';

const calls = vi.hoisted(() => ({ recordInteraction: vi.fn(), push: vi.fn() }));

vi.mock('@zigordev/rum', () => ({ recordInteraction: calls.recordInteraction }));

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: calls.push }) }));

function Marks() {
  const { chosen, cited } = useSystem();
  return <output data-testid="marks">{`${chosen} ${cited?.join(' ') ?? 'none'}`}</output>;
}

function render(node: ReactNode, locale: Locale = 'en'): Promise<HTMLElement> {
  return renderAlone(
    <SystemProvider first="platform">
      {node}
      <Marks />
    </SystemProvider>,
    locale
  );
}

function marks() {
  return page.getByTestId('marks');
}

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

const answered = {
  outcome: 'answered',
  answer: 'Kafka carries the emails of the notifications service.',
  sources: [
    { label: 'Notifications service', path: '/#projects-notifications' },
    { label: 'Projects · Notifications', path: '/projects/notifications' },
  ],
};

const sent: unknown[] = [];

function answerWith(status: number, body: unknown): void {
  vi.stubGlobal('fetch', async (request: Request) => {
    sent.push(await request.json());
    return new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    });
  });
}

function answerLater(body: unknown): () => void {
  let release = (): void => undefined;
  const released = new Promise<void>((resolve) => {
    release = resolve;
  });
  vi.stubGlobal('fetch', async (request: Request) => {
    sent.push(await request.json());
    await released;
    return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } });
  });
  return () => release();
}

async function askAbout(words: string, locale: Locale = 'en'): Promise<void> {
  const t = textsIn(locale);
  await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
  await userEvent.keyboard(words);
  await expect
    .element(
      page.getByRole('option', { name: startingWith(t('search.ask.row', { question: words })) })
    )
    .toBeVisible();
  await userEvent.keyboard('{Enter}');
}

function plain(text: string): string {
  return text.replaceAll(/<\/?link>/g, '');
}

function linkTextOf(text: string): string {
  return /<link>(.+)<\/link>/.exec(text)?.[1] ?? '';
}

describe('the Ask bar', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    sent.length = 0;
  });

  it('asks Claude, shows that it reads, then gives the answer, its sources and its fine print', async () => {
    const t = textsIn('en');
    const release = answerLater(answered);
    await render(<CvAsk />);

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await userEvent.keyboard('kafka');
    const ask = page.getByRole('option', {
      name: startingWith(t('search.ask.row', { question: 'kafka' })),
    });
    await expect.element(ask).toHaveAttribute('data-highlighted');
    expect(ask.element().textContent).toBe(
      `${t('search.ask.row', { question: 'kafka' })}${t('search.ask.rowText')}${t('search.ask.badge')}`
    );
    await userEvent.keyboard('{Enter}');

    await expect.element(page.getByText(t('search.ask.reading'))).toBeVisible();
    expect(sent).toEqual([{ question: 'kafka', language: 'en' }]);
    release();

    await expect.element(page.getByText(answered.answer)).toBeVisible();
    await expect.element(page.getByText(t('search.ask.by'))).toBeVisible();
    await expect.element(page.getByText(t('search.ask.sources'))).toBeVisible();
    await expect
      .element(page.getByRole('link', { name: 'Projects · Notifications' }))
      .toHaveAttribute('href', '/projects/notifications');
    await expect
      .element(page.getByRole('link', { name: linkTextOf(t.raw('search.ask.note')) }))
      .toHaveAttribute('href', '/privacy#ask');
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.question_asked', {
      outcome: 'answered',
    });
    await userEvent.click(page.getByRole('link', { name: linkTextOf(t.raw('search.ask.note')) }));
    await expect.poll(() => calls.push.mock.calls).toEqual([['/privacy#ask']]);
  });

  it('jumps to a cited part on this page, and goes to a cited page elsewhere', async () => {
    answerWith(200, answered);
    await render(
      <>
        <CvAsk />
        <Targets />
      </>
    );

    await askAbout('kafka');
    await userEvent.click(page.getByRole('link', { name: 'Notifications service' }));

    await expect.poll(() => document.activeElement?.id).toBe('projects-notifications');
    expect(window.location.hash).toBe('#projects-notifications');
    expect(calls.push).not.toHaveBeenCalled();

    await askAbout('kafka');
    await userEvent.click(page.getByRole('link', { name: 'Projects · Notifications' }));

    await expect.poll(() => calls.push.mock.calls).toEqual([['/projects/notifications']]);
  });

  it('marks what an answer used while it shows, and chooses the layer that a source names', async () => {
    const t = textsIn('en');
    answerWith(200, {
      ...answered,
      sources: [
        { label: 'Projects · Notifications', path: '/projects/notifications' },
        { label: 'Experience · Entelgy', path: '/#experience-entelgy' },
        { label: 'Contact', path: '/contact' },
      ],
    });
    await render(<CvAsk />);
    await expect.element(marks()).toHaveTextContent('platform none');

    await askAbout('kafka');
    await expect
      .element(marks())
      .toHaveTextContent('platform projects-notifications experience-entelgy');
    await userEvent.click(page.getByRole('button', { name: t('search.ask.newQuestion') }));
    await expect.element(marks()).toHaveTextContent('platform none');

    await askAbout('kafka');
    await expect.element(page.getByText(answered.answer)).toBeVisible();
    await userEvent.click(page.getByRole('link', { name: 'Projects · Notifications' }));

    await expect.element(marks()).toHaveTextContent('notifications none');
    await expect.poll(() => calls.push.mock.calls).toEqual([['/projects/notifications']]);
  });

  it('goes to the home page for a cited part that this page does not hold', async () => {
    answerWith(200, {
      ...answered,
      sources: [{ label: 'Notifications service', path: '/es#projects-notifications' }],
    });
    await render(<CvAsk />, 'es');

    await askAbout('kafka', 'es');
    await userEvent.click(page.getByRole('link', { name: 'Notifications service' }));

    await expect.poll(() => calls.push.mock.calls).toEqual([['/es#projects-notifications']]);
  });

  it('only asks: typed words find nothing in the CV, and one row asks them', async () => {
    const t = textsIn('en');
    await render(<CvAsk />);

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await expect.element(page.getByRole('option').first()).toBeVisible();
    expect(
      page
        .getByRole('option')
        .elements()
        .map((option) => option.textContent)
    ).toEqual([t('search.ask.tryKafka'), t('search.ask.tryPlatform'), t('search.ask.tryBackups')]);
    await userEvent.keyboard('PostgreSQL');

    await expect
      .element(
        page.getByRole('option', {
          name: startingWith(t('search.ask.row', { question: 'PostgreSQL' })),
        })
      )
      .toBeVisible();
    expect(page.getByRole('option').elements()).toHaveLength(1);
  });

  it('offers three questions to try, and asks the one chosen', async () => {
    const t = textsIn('es');
    answerWith(200, answered);
    await render(<CvAsk />, 'es');

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await expect.element(page.getByText(t('search.ask.tryAsking'))).toBeVisible();
    await expect
      .element(page.getByRole('option', { name: t('search.ask.tryKafka') }))
      .toBeVisible();
    await expect
      .element(page.getByRole('option', { name: t('search.ask.tryBackups') }))
      .toBeVisible();
    await userEvent.click(page.getByRole('option', { name: t('search.ask.tryPlatform') }));

    await expect.element(page.getByText(answered.answer)).toBeVisible();
    expect(sent).toEqual([{ question: t('search.ask.tryPlatform'), language: 'es' }]);
    await expect
      .element(page.getByRole('combobox', { name: t('search.label') }))
      .toHaveValue(t('search.ask.tryPlatform'));
  });

  it.each([
    ['not_in_cv', 'notInCv', true],
    ['contact', 'contact', true],
    ['speculation', 'speculation', true],
    ['off_topic', 'offTopic', false],
  ] as const)('says why Claude did not answer: %s', async (refusal, text, contact) => {
    const t = textsIn('es');
    answerWith(200, { outcome: 'refused', refusal });
    await render(<CvAsk />, 'es');

    await askAbout('kafka', 'es');

    await expect.element(page.getByText(plain(t.raw(`search.ask.${text}`)))).toBeVisible();
    expect(document.querySelectorAll('a[href="/es/contact"]')).toHaveLength(contact ? 1 : 0);
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.question_asked', {
      outcome: refusal,
    });
    if (contact) {
      await userEvent.click(
        page.getByRole('link', { name: linkTextOf(t.raw(`search.ask.${text}`)) })
      );
      await expect.poll(() => calls.push.mock.calls).toEqual([['/es/contact']]);
      await expect
        .element(page.getByText(plain(t.raw(`search.ask.${text}`))))
        .not.toBeInTheDocument();
    }
  });

  it.each([
    [429, { code: 'request.rate_limited' }, 'limited', 'limited'],
    [
      429,
      { code: 'question.budget_spent', params: { resumesOn: '2027-01-01' } },
      'budgetSpent',
      'budget_spent',
    ],
    [503, { code: 'question.unavailable' }, 'unavailable', 'unavailable'],
    [502, { code: 'question.upstream_failed' }, 'failed', 'failed'],
  ] as const)(
    'says what stopped Claude when the API answers %i',
    async (status, problem, text, outcome) => {
      const t = textsIn('en');
      answerWith(status, {
        type: 'about:blank',
        title: 'Problem',
        status,
        detail: 'No answer',
        ...problem,
      });
      await render(<CvAsk />);

      await askAbout('kafka');

      await expect.element(page.getByText(plain(t.raw(`search.ask.${text}`)))).toBeVisible();
      expect(calls.recordInteraction).toHaveBeenCalledWith('search.question_asked', { outcome });
    }
  );

  it('says that Claude could not answer when the API cannot be reached', async () => {
    const t = textsIn('en');
    vi.stubGlobal('fetch', async () => {
      throw new TypeError('Failed to fetch');
    });
    await render(<CvAsk />);

    await askAbout('kafka');

    await expect.element(page.getByText(t('search.ask.failed'))).toBeVisible();
  });

  it('sends no question longer than the API takes, and says how long one may be', async () => {
    const t = textsIn('en');
    answerWith(200, answered);
    await render(<CvAsk />);
    const input = page.getByRole('combobox', { name: t('search.label') });

    await userEvent.click(input);
    await userEvent.fill(input, 'k'.repeat(501));
    await userEvent.keyboard('{Enter}');

    await expect.element(page.getByText(t('search.ask.tooLong', { longest: 500 }))).toBeVisible();
    expect(sent).toEqual([]);
    expect(calls.recordInteraction).toHaveBeenCalledWith('search.question_asked', {
      outcome: 'too_long',
    });
  });

  it('asks with the Ask button of the field', async () => {
    const t = textsIn('en');
    answerWith(200, answered);
    await render(<CvAsk />);

    await userEvent.click(page.getByRole('combobox', { name: t('search.label') }));
    await userEvent.keyboard('backups');
    await userEvent.click(
      page.getByRole('button', { name: t('search.ask.button'), exact: true, includeHidden: true })
    );

    await expect.element(page.getByText(answered.answer)).toBeVisible();
    expect(sent).toEqual([{ question: 'backups', language: 'en' }]);
  });

  it('starts again from New question, and drops the answer once the words change', async () => {
    const t = textsIn('en');
    answerWith(200, answered);
    await render(<CvAsk />);
    const input = page.getByRole('combobox', { name: t('search.label') });

    await askAbout('kafka');
    await expect.element(page.getByText(answered.answer)).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: t('search.ask.newQuestion') }));

    await expect.element(input).toHaveValue('');
    await expect.element(input).toHaveFocus();
    await expect.element(page.getByText(t('search.ask.tryAsking'))).toBeVisible();

    await askAbout('kafka');
    await expect.element(page.getByText(answered.answer)).toBeVisible();
    await userEvent.keyboard(' topics');

    await expect.element(page.getByText(answered.answer)).not.toBeInTheDocument();
    await expect
      .element(
        page.getByRole('option', {
          name: startingWith(t('search.ask.row', { question: 'kafka topics' })),
        })
      )
      .toBeVisible();
  });

  it('drops an answer that arrives after its question is gone', async () => {
    const t = textsIn('en');
    const release = answerLater(answered);
    await render(<CvAsk />);

    await askAbout('kafka');
    await expect.element(page.getByText(t('search.ask.reading'))).toBeVisible();
    await userEvent.click(page.getByRole('button', { name: t('search.ask.newQuestion') }));
    release();
    await new Promise((resolve) => setTimeout(resolve, 100));

    await expect.element(page.getByText(answered.answer)).not.toBeInTheDocument();
    expect(calls.recordInteraction).not.toHaveBeenCalledWith(
      'search.question_asked',
      expect.anything()
    );
  });
});
