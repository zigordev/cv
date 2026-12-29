import '@zigordev/ui/ui.css';
import { type MouseEvent, useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { layers, layersWith } from '../../test/layers.ts';
import { followed } from '../../test/navigation.tsx';
import { cleanup, render } from '../../test/render.tsx';
import { LayerStack } from './layer-stack.client.tsx';
import type { Layer } from './stack.ts';

vi.mock(
  '../i18n/navigation.ts',
  async () => (await import('../../test/navigation.tsx')).navigation
);

const onOpen = vi.fn((event: MouseEvent) => event.preventDefault());
const onGone = vi.fn();

interface StageProps {
  readonly all?: readonly Layer[];
  readonly cited?: readonly string[];
  readonly leaving?: boolean;
}

function Stage({ all = layers, cited, leaving }: StageProps) {
  const [chosen, choose] = useState('base');
  return (
    <div style={{ inlineSize: '560px', marginBlockStart: '80px' }}>
      <LayerStack
        label="Projects"
        layers={all}
        chosen={chosen}
        cited={cited}
        leaving={leaving}
        onChoose={choose}
        onOpen={onOpen}
        onGone={onGone}
      />
    </div>
  );
}

function Departure() {
  const [leaving, leave] = useState(false);
  return (
    <>
      <button type="button" onClick={() => leave(true)}>
        Leave
      </button>
      <Stage leaving={leaving} />
    </>
  );
}

function layer(name: string) {
  return page.getByRole('link', { name: new RegExp(`^${name},`) });
}

function namesWith(mark: string): (string | null)[] {
  return [...document.querySelectorAll(`a[${mark}]`)].map((link) =>
    link.getAttribute('aria-label')
  );
}

function wordsOf(name: string): Element {
  const words = [...document.querySelectorAll('svg text')].find(
    (text) => text.textContent === name
  );
  if (words === undefined) {
    throw new Error(`No layer is called ${name}`);
  }
  return words;
}

function press(name: string, options: MouseEventInit = {}, pointerType = 'mouse'): void {
  const target = wordsOf(name);
  const event = { bubbles: true, cancelable: true, ...options };
  target.dispatchEvent(new PointerEvent('pointerdown', { ...event, pointerType }));
  target.dispatchEvent(new PointerEvent('pointerover', { ...event, pointerType }));
  target.dispatchEvent(new MouseEvent('click', event));
}

beforeEach(async () => {
  await page.viewport(1280, 900);
});

afterEach(() => {
  cleanup();
  onOpen.mockClear();
  onGone.mockClear();
  followed.mockClear();
});

describe('the stack of layers', () => {
  it('is a list of links, one for each layer, and marks the chosen one', async () => {
    await render(<Stage />);

    const links = page.getByRole('navigation', { name: 'Projects' }).getByRole('link').elements();
    expect(links.map((link) => link.getAttribute('aria-label')).toSorted()).toEqual([
      'App, Product',
      'Base, Shared base',
      'Idea, Product',
      'Service, Shared service',
    ]);
    await expect.element(layer('Service')).toHaveAttribute('href', '/projects/service');
    await expect.element(layer('Idea')).toHaveAttribute('href', '#projects-idea');
    expect(namesWith('aria-current="true"')).toEqual(['Base, Shared base']);
    expect(namesWith('data-lit')).toEqual(['Base, Shared base']);
    expect(namesWith('data-planned')).toEqual(['Idea, Product']);
  });

  it('chooses the layer that a mouse points at, and lifts what lies above it', async () => {
    await render(<Stage />);

    await userEvent.hover(page.elementLocator(wordsOf('Service')));

    await expect.poll(() => namesWith('data-lit')).toEqual(['Service, Shared service']);
    expect(namesWith('data-raised').toSorted()).toEqual(['App, Product', 'Idea, Product']);
    expect(namesWith('data-sunk')).toEqual(['Base, Shared base']);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('tints every layer that a product stands on', async () => {
    await render(<Stage />);

    await userEvent.hover(page.elementLocator(wordsOf('App')));

    await expect.poll(() => namesWith('data-lit')).toEqual(['App, Product']);
    expect(namesWith('data-under')).toEqual(['Base, Shared base', 'Service, Shared service']);
  });

  it('makes room for more products, by name on a computer and by logo alone on a phone', async () => {
    await render(<Stage all={layersWith(6)} />);
    const named = () =>
      [...document.querySelectorAll('a[data-level="2"] text')].filter((text) =>
        text.checkVisibility()
      );

    expect(document.querySelectorAll('a[data-level="2"]')).toHaveLength(6);
    expect(named()).toHaveLength(6);

    await page.viewport(390, 844);
    expect(named()).toEqual([]);
    await userEvent.click(layer('Idea 5'));
    await expect.poll(() => namesWith('data-lit')).toEqual(['Idea 5, Product']);
  });

  it('chooses with the keyboard, and opens with Enter', async () => {
    await render(<Stage />);

    await userEvent.tab();
    await userEvent.tab();
    await expect.poll(() => namesWith('data-lit')).toEqual(['Service, Shared service']);
    await userEvent.keyboard('{Enter}');

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'service');
  });

  it('opens a layer that is chosen, and only chooses the one a finger taps first', async () => {
    await render(<Stage />);

    press('Service', {}, 'touch');
    await expect.poll(() => namesWith('data-lit')).toEqual(['Service, Shared service']);
    expect(onOpen).not.toHaveBeenCalled();
    expect(followed).not.toHaveBeenCalled();
    press('Service', {}, 'touch');

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'service');
  });

  it('opens the layer that a mouse presses, also before its choice shows', async () => {
    await render(<Stage />);

    press('Service');

    expect(onOpen).toHaveBeenCalledExactlyOnceWith(expect.anything(), 'service');
  });

  it('reads the name and the note of a layer as two words', async () => {
    await render(<Stage />);

    expect(layer('Service').element().textContent).toBe('Service Shared service');
  });

  it('never opens a layer that has no page yet', async () => {
    await render(<Stage />);

    press('Idea');
    press('Idea');

    await expect.poll(() => namesWith('data-lit')).toEqual(['Idea, Product']);
    expect(onOpen).not.toHaveBeenCalled();
    expect(followed).not.toHaveBeenCalled();
  });

  it('leaves a press with a key held to the browser, which opens a new tab', async () => {
    await render(<Stage />);

    press('Base', { metaKey: true });

    expect(onOpen).not.toHaveBeenCalled();
    expect(followed).toHaveBeenCalledExactlyOnceWith('/projects/base');
  });

  it('shows what an answer used, and a pointer changes nothing then', async () => {
    await render(<Stage cited={['service', 'app']} />);

    expect(namesWith('data-lit').toSorted()).toEqual(['App, Product', 'Service, Shared service']);
    expect(namesWith('data-raised')).toEqual([]);
    await userEvent.hover(page.elementLocator(wordsOf('Service')));

    expect(namesWith('aria-current="true"')).toEqual(['Base, Shared base']);
    press('Base');
    expect(onOpen).not.toHaveBeenCalled();
  });

  it('moves the chosen layer to the middle, where its page draws it, and says when it is there', async () => {
    await render(<Departure />);
    await Promise.all(document.getAnimations().map(({ finished }) => finished));
    await userEvent.click(page.getByRole('button', { name: 'Leave' }));
    await expect.poll(() => onGone.mock.calls.length).toBe(1);

    const face = document.querySelectorAll('a[data-lit] path')[1]?.getBoundingClientRect();
    const { left = 0, top = 0, width = 0, height = 0 } = face ?? {};
    expect(left + width / 2).toBeCloseTo(640, 0);
    expect(Math.abs(top + height / 2 - 500)).toBeLessThan(8);
  });

  it('keeps the layer that leaves, whatever comes under the pointer or gets the focus', async () => {
    await render(<Stage leaving />);

    press('Service');
    await userEvent.tab();
    await userEvent.tab();

    expect(namesWith('data-lit')).toEqual(['Base, Shared base']);
  });

  it('says nothing once it has gone before it got there', async () => {
    await render(<Stage leaving />);
    cleanup();
    await new Promise((resolve) => setTimeout(resolve, 50));

    expect(onGone).not.toHaveBeenCalled();
  });
});
