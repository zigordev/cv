import { describe, expect, it } from 'vitest';
import { testLocale } from '../../../test/locale.ts';
import { openGraphLocales, pageMetadata } from './page-metadata.ts';

describe('the tags of a page', () => {
  it('give its address in its language, as the canonical one and in the share preview', async () => {
    testLocale.current = 'es';

    expect(
      await pageMetadata({ path: '/contact', title: 'Contacto', description: 'Un mensaje' })
    ).toEqual({
      title: 'Contacto',
      description: 'Un mensaje',
      alternates: { canonical: '/es/contact' },
      openGraph: {
        type: 'website',
        siteName: 'Zigor López',
        title: 'Contacto',
        description: 'Un mensaje',
        url: '/es/contact',
        locale: 'es_ES',
        alternateLocale: ['en_GB', 'eu_ES'],
      },
      twitter: { card: 'summary_large_image' },
    });
  });

  it('mark the home page as a profile, at the bare address in English', async () => {
    const metadata = await pageMetadata({
      path: '/',
      title: 'Zigor',
      description: 'CV',
      type: 'profile',
    });

    expect(metadata.alternates).toEqual({ canonical: '/' });
    expect(metadata.openGraph).toMatchObject({
      type: 'profile',
      url: '/',
      locale: 'en_GB',
      alternateLocale: ['es_ES', 'eu_ES'],
    });
  });

  it('name each language as Open Graph knows it, with English as in Britain', () => {
    expect(openGraphLocales).toEqual({ en: 'en_GB', es: 'es_ES', eu: 'eu_ES' });
  });
});
