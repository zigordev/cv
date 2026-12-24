import { NextIntlClientProvider } from 'next-intl';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../../test/locale.ts';
import { asHtml, textsIn } from '../../../../test/texts.ts';
import { locales, pathIn } from '../../../i18n/locales.ts';
import { messagesOf } from '../../../i18n/messages.ts';
import ContactPage, { generateMetadata } from './page.tsx';

async function contactPageIn(locale: (typeof locales)[number]): Promise<string> {
  testLocale.current = locale;
  return renderToStaticMarkup(
    <NextIntlClientProvider locale={locale} messages={messagesOf(locale)} timeZone="UTC">
      {await ContactPage()}
    </NextIntlClientProvider>
  );
}

describe('the contact page', () => {
  it('names itself, then holds the form, its notice and the profiles, in every language', async () => {
    for (const locale of locales) {
      const t = textsIn(locale);
      const html = await contactPageIn(locale);

      expect(html).toContain(
        `<h1 class="ds-page-header__title">${asHtml(t('cv.contact.title'))}</h1>`
      );
      expect(html).not.toContain('ds-page-header__description');
      expect(html).toMatch(/<form [^>]*novalidate=""/i);
      expect(html).toContain(asHtml(t('contact.send')));
      expect(html).toContain(asHtml(t('contact.notice')));
      expect(html).toContain(asHtml(t('contact.object')));
      expect(html).toContain(
        `href="${locale === 'en' ? '' : `/${locale}`}/privacy">${asHtml(t('contact.privacy'))}</a>`
      );
      expect(html).toContain(`<h2 id="elsewhere">${asHtml(t('contact.elsewhere'))}</h2>`);
      const newTab = `<span class="ds-visually-hidden"> ${asHtml(t('app.newTab'))}</span>`;
      expect(html).toContain(
        `<h3><a href="https://github.com/zigordev" target="_blank" rel="noopener">GitHub${newTab}</a></h3>`
      );
      expect(html).toContain('github.com/zigordev</div>');
      expect(html).toContain(
        `<h3><a href="https://www.linkedin.com/in/zigor-l%C3%B3pez-san-pelayo-728660239" target="_blank" rel="noopener">LinkedIn${newTab}</a></h3>`
      );
      expect(html).toContain('linkedin.com/in/zigor-lópez-san-pelayo-728660239</div>');
      expect(await generateMetadata()).toMatchObject({
        title: t('contact.metaTitle'),
        description: t('contact.metaDescription'),
        alternates: { canonical: pathIn(locale, '/contact') },
        openGraph: { type: 'website', url: pathIn(locale, '/contact') },
      });
    }
  });

  it('asks for the name, the address and the message, and hides the trap from people', async () => {
    const t = textsIn('en');
    const html = await contactPageIn('en');

    expect(html).toMatch(/<input [^>]*autocomplete="name"/i);
    expect(html).toMatch(/<input [^>]*type="email"/);
    expect(html).toContain(asHtml(t('contact.emailHint')));
    expect(html).toMatch(/<textarea [^>]*rows="6"/);
    expect(html).toMatch(
      new RegExp(
        `<div class="[^"]+" aria-hidden="true"><label>${asHtml(t('contact.website'))}<input type="text" tabindex="-1" autoComplete="off" name="website"`,
        'i'
      )
    );
  });
});
