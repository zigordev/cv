import '@zigordev/ui/ui.css';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../test/render.tsx';
import { OpenLayer, type OpenLayerProps } from './open-layer.client.tsx';

const opened: Omit<OpenLayerProps, 'children'> = {
  label: 'Show',
  pieces: [
    { id: 'browser', name: 'Browser', icon: 'globe' },
    { id: 'api', name: 'API', icon: 'server' },
    { id: 'database', name: 'A database of notes', icon: 'database' },
  ],
  places: [
    { id: 'outside', name: 'Outside', pieces: ['browser'] },
    { id: 'server', name: 'Server', pieces: ['api', 'database'] },
  ],
  rows: ['browser api database . . .'],
  flows: [
    {
      id: 'read',
      label: 'Read',
      title: 'Reading a note',
      text: 'The browser asks for a note.',
      steps: [
        { piece: 'browser', text: 'Sends the request.' },
        { piece: 'api', text: 'Reads the note.' },
        { piece: 'database', text: 'Keeps the notes.' },
      ],
    },
    {
      id: 'check',
      label: 'Check',
      title: 'Checking the health',
      text: 'The API looks at itself.',
      steps: [
        { piece: 'api', text: 'Answers for its parts.' },
        { piece: 'database', text: 'Answers a query.' },
      ],
      note: { icon: 'lock', text: 'No note leaves the server.' },
    },
  ],
};

function pieces(mark: string): (string | undefined)[] {
  return [...document.querySelectorAll<SVGElement>(`[data-piece][${mark}]`)]
    .map((piece) => piece.dataset.piece)
    .toSorted();
}

function piece(id: string): Element {
  const found = document.querySelector(`[data-piece="${id}"]`);
  if (found === null) {
    throw new Error(`No piece is called ${id}`);
  }
  return found;
}

beforeEach(async () => {
  await page.viewport(1280, 1000);
});

afterEach(cleanup);

describe('an opened layer', () => {
  it('starts with its first flow: its text, its steps and its pieces lit', async () => {
    await render(<OpenLayer {...opened}>The heading</OpenLayer>);

    await expect.element(page.getByText('The heading')).toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Read' }))
      .toHaveAttribute('aria-pressed', 'true');
    await expect.element(page.getByRole('heading', { name: 'Reading a note' })).toBeVisible();
    expect(
      page
        .getByRole('region', { name: 'Reading a note' })
        .getByRole('listitem')
        .elements()
        .map((step) => step.textContent)
    ).toEqual([
      '1 BrowserSends the request.',
      '2 APIReads the note.',
      '3 A database of notesKeeps the notes.',
    ]);
    expect(pieces('data-lit')).toEqual(['api', 'browser', 'database']);
    expect(page.getByRole('region', { name: 'Checking the health' }).elements()).toEqual([]);
  });

  it('shows another flow at a press, with its note, and lights its pieces only', async () => {
    await render(<OpenLayer {...opened}>The heading</OpenLayer>);

    await userEvent.click(page.getByRole('button', { name: 'Check' }));

    await expect.element(page.getByRole('heading', { name: 'Checking the health' })).toBeVisible();
    await expect.element(page.getByText('No note leaves the server.')).toBeVisible();
    await expect.element(page.getByText('The browser asks for a note.')).not.toBeVisible();
    await expect
      .element(page.getByRole('button', { name: 'Read' }))
      .toHaveAttribute('aria-pressed', 'false');
    expect(pieces('data-lit')).toEqual(['api', 'database']);
  });

  it('marks the step of the piece that is pointed at, and the piece of a step', async () => {
    await render(<OpenLayer {...opened}>The heading</OpenLayer>);
    const steps = page.getByRole('region', { name: 'Reading a note' }).getByRole('listitem');

    await userEvent.hover(page.elementLocator(piece('api')));
    await expect.element(steps.nth(1)).toHaveAttribute('data-now');
    expect(pieces('data-now')).toEqual(['api']);

    await userEvent.hover(steps.nth(2));
    await expect.poll(() => pieces('data-now')).toEqual(['database']);

    await userEvent.hover(page.getByText('The heading'));
    await expect.poll(() => pieces('data-now')).toEqual([]);
  });

  it('writes a long name smaller, so it stays on its piece', async () => {
    await render(<OpenLayer {...opened}>The heading</OpenLayer>);

    expect(piece('database').querySelector('[data-long]')?.textContent).toBe('A database of notes');
    expect(piece('api').querySelector('[data-long]')).toBeNull();
  });
});
