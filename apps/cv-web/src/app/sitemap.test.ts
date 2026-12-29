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
    expect(sitemapOf('https://cv.zigordev.com').map((entry) => entry.url)).toHaveLength(16);
  });

  it('links each page to itself in the other language, with English as the default', () => {
    const contact = {
      en: 'https://cv.zigordev.com/contact',
      es: 'https://cv.zigordev.com/es/contact',
      'x-default': 'https://cv.zigordev.com/contact',
    };
    const entries = sitemapOf('https://cv.zigordev.com');

    expect(entries.filter((entry) => entry.url.endsWith('/contact'))).toEqual([
      { url: contact.en, alternates: { languages: contact } },
      { url: contact.es, alternates: { languages: contact } },
    ]);
    expect(entries.slice(0, 2).map((entry) => entry.url)).toEqual([
      'https://cv.zigordev.com/',
      'https://cv.zigordev.com/es',
    ]);
  });

  it("uses the app's own address", () => {
    expect(sitemap()[0]?.url).toBe('http://cv.localhost/');
  });
});
