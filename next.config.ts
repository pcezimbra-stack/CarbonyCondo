import type { NextConfig } from 'next';

const isProd = process.env.NODE_ENV === 'production';

function normalizeBasePath(raw?: string): string {
  if (!raw) return '';
  let value = raw.trim();
  if (!value) return '';

  if (/^https?:\/\//i.test(value)) {
    try {
      value = new URL(value).pathname;
    } catch {
      return '';
    }
  }

  value = value.replace(/\/+$/, '');
  if (!value || value === '/') return '';
  return value.startsWith('/') ? value : `/${value}`;
}

const normalizedBasePath = normalizeBasePath(process.env.NEXT_PUBLIC_BASE_PATH);

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  trailingSlash: true,
  basePath: isProd && normalizedBasePath ? normalizedBasePath : undefined,
  assetPrefix: isProd ? normalizedBasePath || './' : undefined,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: false,
  },
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  transpilePackages: ['motion'],
  webpack: (config, { dev }) => {
    // HMR is disabled in AI Studio via DISABLE_HMR env var.
    // Do not modify—file watching is disabled to prevent flickering during agent edits.
    if (dev && process.env.DISABLE_HMR === 'true') {
      config.watchOptions = {
        ignored: /.*/,
      };
    }
    return config;
  },
};

export default nextConfig;
