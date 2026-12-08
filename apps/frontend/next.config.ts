import type { NextConfig } from 'next';

const BACKEND_URL = process.env.BACKEND_URL ?? 'http://localhost:4000';
const backend = new URL(BACKEND_URL);

const nextConfig: NextConfig = {
  // CMS pages render per request so admin changes appear instantly.
  cacheComponents: false,
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': { loaders: ['@tailwindcss/turbopack'], as: '*.css' },
    },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    qualities: [60, 75, 85],
    remotePatterns: [
      { protocol: backend.protocol.replace(':', '') as 'http' | 'https', hostname: backend.hostname, port: backend.port, pathname: '/uploads/**' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
    // Local development serves uploads from localhost:4000, a private address.
    // Next 16 blocks optimising private IPs unless explicitly allowed.
    dangerouslyAllowLocalIP: process.env.ALLOW_LOCAL_MEDIA !== 'false',
  },
  /**
   * The browser only ever talks to this Next.js origin. /api/v1 and /uploads are
   * proxied to NestJS, so the HTTP-only session cookie is first-party and
   * SameSite=Lax applies cleanly.
   */
  async rewrites() {
    return [
      { source: '/api/v1/:path*', destination: `${BACKEND_URL}/api/v1/:path*` },
      { source: '/uploads/:path*', destination: `${BACKEND_URL}/uploads/:path*` },
    ];
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        ],
      },
      { source: '/admin/:path*', headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }] },
    ];
  },
};

export default nextConfig;
