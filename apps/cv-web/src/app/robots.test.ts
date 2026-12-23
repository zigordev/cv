import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { stubAppEnv } from '../../test/env.ts';
import robots, { robotsOf } from './robots.ts';

beforeEach(() => {
  stubAppEnv();
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('robots.txt', () => {
  it('lets every crawler read the pages, but not the API or the photo, and points to the sitemap', () => {
    expect(robotsOf('https://cv.zigordev.com')).toEqual({
      rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/photo'] },
      sitemap: 'https://cv.zigordev.com/sitemap.xml',
    });
  });

  it("uses the app's own address", () => {
    expect(robots().sitemap).toBe('http://cv.localhost/sitemap.xml');
  });
});
