import type { NextConfig } from 'next';

// Validates the environment when dev or build starts, not on first use.
import './src/server/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
  // The e2e run sets it: Next allows one dev server per build folder.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  devIndicators: false,
  poweredByHeader: false,
};

export default nextConfig;
