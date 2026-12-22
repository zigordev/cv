import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../test/locale.ts';
import { asHtml, textsIn } from '../../../test/texts.ts';
import Home from './page.tsx';

describe('the home page', () => {
  it('names the CV and says its pages are on the way', async () => {
    const html = renderToStaticMarkup(await Home());

    const en = textsIn('en');
    expect(html).toContain(`<h1 class="ds-page-header__title">${asHtml(en('home.title'))}</h1>`);
    expect(html).toContain(asHtml(en('home.soon')));
    expect(html).not.toContain('<a ');
  });

  it('says it in Spanish when Spanish is chosen', async () => {
    testLocale.current = 'es';

    const html = renderToStaticMarkup(await Home());

    expect(html).toContain(asHtml(textsIn('es')('home.soon')));
  });
});
