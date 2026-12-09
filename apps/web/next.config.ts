import type { NextConfig } from 'next';

// Validates the environment when dev or build starts, not on first use.
import './lib/env';

const nextConfig: NextConfig = {
  transpilePackages: ['@roll-bound/ui'],
};

export default nextConfig;
