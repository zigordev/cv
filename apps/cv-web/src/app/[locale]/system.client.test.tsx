import { act } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { cleanup, render } from '../../../test/render.tsx';
import { Cited, Front, layerOf, partOf, SystemProvider, useSystem } from './system.client.tsx';

afterEach(cleanup);

function Controls() {
  const { chosen, cite, leave } = useSystem();
  return (
    <>
      <output>{chosen}</output>
      <button type="button" onClick={() => cite(['experience-dehn'])}>
        Cite
      </button>
      <button type="button" onClick={() => leave(true)}>
        Leave
      </button>
    </>
  );
}

describe('what the pages share', () => {
  it('starts at the first layer, and marks what an answer cites and that the page is leaving', async () => {
    await render(
      <SystemProvider first="platform">
        <Controls />
        <Front className="front">
          <Cited part="experience-dehn" className="cited">
            DEHN
          </Cited>
          <Cited part="experience-wise" className="cited">
            Wise
          </Cited>
        </Front>
      </SystemProvider>
    );
    await expect.element(page.getByRole('status')).toHaveTextContent('platform');
    expect(document.querySelectorAll('[data-cited], [data-leaving]')).toHaveLength(0);

    await userEvent.click(page.getByRole('button', { name: 'Cite' }));
    await expect.element(page.getByText('DEHN')).toHaveAttribute('data-cited');
    await expect.element(page.getByText('Wise')).not.toHaveAttribute('data-cited');

    await userEvent.click(page.getByRole('button', { name: 'Leave' }));
    expect(document.querySelector('.front')?.hasAttribute('data-leaving')).toBe(true);
  });

  it('says so when a part stands outside of it', async () => {
    const silent = vi.spyOn(console, 'error').mockImplementation(() => undefined);

    await expect(act(() => render(<Controls />))).rejects.toThrow('outside its provider');

    silent.mockRestore();
  });

  it('reads the part and the layer that an address of an answer names', () => {
    expect(partOf('/#experience-dehn')).toBe('experience-dehn');
    expect(partOf('/es#projects-cv')).toBe('projects-cv');
    expect(partOf('/es/projects/design-system')).toBe('projects-design-system');
    expect(partOf('/contact')).toBeUndefined();
    expect(layerOf('projects-design-system')).toBe('design-system');
    expect(layerOf('experience-dehn')).toBeUndefined();
  });
});
