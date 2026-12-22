import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { config, proxy } from './proxy.ts';

afterEach(() => {
  vi.unstubAllEnvs();
});

function policyOf(headers: Headers, name: string): string {
  return headers.get(name) ?? '';
}

describe('the proxy', () => {
  it('gives each page a policy with a fresh nonce, and hands the same policy to Next.js', () => {
    const first = proxy(new NextRequest('http://cv.localhost/sign-in'));
    const second = proxy(new NextRequest('http://cv.localhost/sign-in'));

    const policy = policyOf(first.headers, 'content-security-policy');
    expect(policy).toMatch(/script-src 'self' 'nonce-[A-Za-z0-9+/=]+' 'strict-dynamic'/);
    expect(policyOf(first.headers, 'x-middleware-request-content-security-policy')).toBe(policy);
    expect(policyOf(second.headers, 'content-security-policy')).not.toBe(policy);
    expect(policy).not.toContain('unsafe-eval');
  });

  it("allows the dev server's needs under next dev", () => {
    vi.stubEnv('NODE_ENV', 'development');

    const response = proxy(new NextRequest('http://localhost:3001/'));

    expect(policyOf(response.headers, 'content-security-policy')).toContain("'unsafe-eval'");
  });

  it('serves English at the address without a language, and leaves a Spanish address as it is', () => {
    const english = proxy(new NextRequest('http://cv.localhost/notes?status=open'));
    const spanish = proxy(new NextRequest('http://cv.localhost/es/notes'));

    expect(english.headers.get('x-middleware-rewrite')).toBe(
      'http://cv.localhost/en/notes?status=open'
    );
    expect(english.headers.get('x-middleware-request-x-next-intl-locale')).toBe('en');
    expect(spanish.headers.get('x-middleware-rewrite')).toBeNull();
    expect(spanish.headers.get('x-middleware-request-x-next-intl-locale')).toBe('es');
    expect(policyOf(spanish.headers, 'x-middleware-request-content-security-policy')).toBe(
      policyOf(spanish.headers, 'content-security-policy')
    );
  });

  it('sends an address with the English prefix to the one without, and keeps no cookie', () => {
    const response = proxy(new NextRequest('http://cv.localhost/en/notes'));

    expect(response.status).toBe(307);
    expect(response.headers.get('location')).toBe('http://cv.localhost/notes');
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it("never moves a person to another language for the browser's", () => {
    const response = proxy(
      new NextRequest('http://cv.localhost/', {
        headers: { 'accept-language': 'es-ES,es;q=0.9' },
      })
    );

    expect(response.headers.get('location')).toBeNull();
    expect(response.headers.get('x-middleware-rewrite')).toBe('http://cv.localhost/en');
    expect(response.headers.get('set-cookie')).toBeNull();
  });

  it('names the page in every language, with English as the default, for search engines', () => {
    const response = proxy(new NextRequest('http://cv.localhost/es/notes'));

    expect(response.headers.get('link')).toBe(
      [
        '<http://cv.localhost/notes>; rel="alternate"; hreflang="en"',
        '<http://cv.localhost/es/notes>; rel="alternate"; hreflang="es"',
        '<http://cv.localhost/notes>; rel="alternate"; hreflang="x-default"',
      ].join(', ')
    );
  });

  it('runs for prefetches too, so a link to an English page finds it', () => {
    expect(config.matcher[0]).not.toHaveProperty('missing');
  });

  it('leaves out the API, the static files, the logo and the health route', () => {
    const source = config.matcher[0]?.source ?? '';
    const covered = (path: string) => new RegExp(`^${source}$`).test(path);

    expect(covered('/')).toBe(true);
    expect(covered('/sign-in')).toBe(true);
    expect(covered('/notes/icon.svg-ideas')).toBe(true);
    expect(covered('/api/auth/get-session')).toBe(false);
    expect(covered('/_next/static/chunks/a.js')).toBe(false);
    expect(covered('/health')).toBe(false);
    for (const logo of [
      '/favicon.ico',
      '/icon.svg',
      '/apple-icon.png',
      '/opengraph-image.png',
      '/logo/email.png',
    ]) {
      expect(covered(logo), logo).toBe(false);
    }
  });
});
