import type { MetadataRoute } from 'next';
import { getConfig } from '../lib/config.ts';

export const dynamic = 'force-dynamic';

export function robotsOf(base: string): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/photo'] },
    sitemap: new URL('/sitemap.xml', base).href,
  };
}

export default function robots(): MetadataRoute.Robots {
  return robotsOf(getConfig().APP_URL);
}
