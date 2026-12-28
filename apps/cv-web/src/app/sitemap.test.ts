import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubAppEnv } from '../../test/env.ts';
import sitemap, { sitemapOf, sitemapPaths } from './sitemap.ts';

beforeEach(() => {
  stubAppEnv();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the sitemap', () => {
  it('lists every page in every language: the home page, the project pages, contact and privacy', () => {
    expect(sitemapPaths).toEqual([
      '/',
      '/projects/platform',
      '/projects/toolkit',
      '/projects/notifications',
      '/projects/design-system',
      '/projects/cv',
      '/contact',
      '/privacy',
    ]);
    expect(sitemapOf('https://cv.zigordev.com').map((entry) => entry.url)).toHaveLength(24);
  });

  it('links each page to itself in the other languages, with English as the default', () => {
    const contact = {
      en: 'https://cv.zigordev.com/contact',
      es: 'https://cv.zigordev.com/es/contact',
      eu: 'https://cv.zigordev.com/eu/contact',
      'x-default': 'https://cv.zigordev.com/contact',
    };
    const entries = sitemapOf('https://cv.zigordev.com');

    expect(entries.filter((entry) => entry.url.endsWith('/contact'))).toEqual([
      { url: contact.en, alternates: { languages: contact } },
      { url: contact.es, alternates: { languages: contact } },
      { url: contact.eu, alternates: { languages: contact } },
    ]);
    expect(entries.slice(0, 3).map((entry) => entry.url)).toEqual([
      'https://cv.zigordev.com/',
      'https://cv.zigordev.com/es',
      'https://cv.zigordev.com/eu',
    ]);
  });

  it("uses the app's own address", () => {
    expect(sitemap()[0]?.url).toBe('http://cv.localhost/');
  });
});
