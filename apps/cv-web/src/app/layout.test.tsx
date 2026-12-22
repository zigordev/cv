import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import RootLayout, { generateMetadata } from './layout.tsx';

beforeEach(() => {
  vi.stubEnv('OTEL_SERVICE_NAME', 'cv-web');
  vi.stubEnv('APP_URL', 'http://cv.localhost');
  vi.stubEnv('API_URL', 'http://cv-api:3000');
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('the root layout', () => {
  it("gives every page the product's address, so the share image gets a full one", async () => {
    expect(await generateMetadata()).toEqual({
      metadataBase: new URL('http://cv.localhost'),
    });
  });

  it('passes the page through, since the layout of each language draws the html', () => {
    expect(RootLayout({ children: 'page' })).toBe('page');
  });
});
