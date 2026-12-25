import type { NextConfig } from 'next';

// Validates the environment when dev or build starts, not on first use.
import { env } from './src/shared/lib/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
  // The server boundary check builds into its own folder.
  distDir: env.NEXT_DIST_DIR,
  devIndicators: false,
  turbopack: {
    rules: { '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' } },
  },
};

export default nextConfig;
