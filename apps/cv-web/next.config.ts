import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  htmlLimitedBots: /.*/,
  logging: { browserToTerminal: false },
  redirects: () => [
    { source: '/eu', destination: '/', permanent: true },
    { source: '/eu/:path+', destination: '/:path+', permanent: true },
  ],
  transpilePackages: ['cv-api-client'],
};

export default createNextIntlPlugin('./src/i18n/request.ts')(nextConfig);
