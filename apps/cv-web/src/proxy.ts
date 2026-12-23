import type { NextRequest, NextResponse } from 'next/server';
import createMiddleware from 'next-intl/middleware';
import { routing } from './i18n/routing.ts';
import { contentSecurityPolicy, newNonce } from './lib/csp.ts';

const policyHeader = 'content-security-policy';

const handleLanguage = createMiddleware(routing);

export function proxy(request: NextRequest): NextResponse {
  const policy = contentSecurityPolicy({
    nonce: newNonce(),
    development: process.env.NODE_ENV === 'development',
  });
  request.headers.set(policyHeader, policy);
  const response = handleLanguage(request);
  response.headers.set(policyHeader, policy);
  return response;
}

export const config = {
  matcher: [
    {
      source:
        '/((?!api/|_next/static|_next/image|health$|photo$|favicon.ico$|icon.svg$|apple-icon.png$|opengraph-image.png$|(?:[^/]+/)*opengraph-image/|sitemap.xml$|robots.txt$|logo/).*)',
    },
  ],
};
