import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: 'https', hostname: 'http2.mlstatic.com' }],
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          {
            key: 'Content-Security-Policy',
            value:
              "default-src 'self'; script-src 'self' 'unsafe-inline'" +
              (process.env.NODE_ENV === 'development' ? " 'unsafe-eval'" : '') +
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://http2.mlstatic.com; font-src 'self'; connect-src 'self'" +
              (process.env.NODE_ENV === 'development' ? ' ws: wss:' : '') +
              "; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://auth.mercadolivre.com.br; object-src 'none'",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
