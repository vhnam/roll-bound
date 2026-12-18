import type { NextConfig } from 'next';

// Validates the environment when dev or build starts, not on first use.
import './src/shared/lib/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
  // The server boundary check builds into its own folder.
  distDir: process.env.NEXT_DIST_DIR || '.next',
  devIndicators: false,
};

export default nextConfig;
