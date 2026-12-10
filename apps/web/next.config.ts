import type { NextConfig } from 'next';

// Validates the environment when dev or build starts, not on first use.
import './src/shared/lib/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
  devIndicators: false,
  poweredByHeader: false,
};

export default nextConfig;
