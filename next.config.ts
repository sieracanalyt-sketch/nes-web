import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  experimental: {
    // Proof photos go through a server action: allow up to 10 MB + form overhead.
    serverActions: { bodySizeLimit: '11mb' },
  },
};

export default nextConfig;
