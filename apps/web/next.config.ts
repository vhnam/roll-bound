import type { NextConfig } from 'next';
import createNextIntlPlugin from 'next-intl/plugin';

// Validates the environment when dev or build starts, not on first use.
import { env } from './src/server/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
  // The e2e run sets it: Next allows one dev server per build folder.
  distDir: env.NEXT_DIST_DIR,
  devIndicators: false,
  turbopack: {
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
  poweredByHeader: false,
};

// Reads the language from src/i18n/request.ts, with no language in the address.
export default createNextIntlPlugin()(nextConfig);
