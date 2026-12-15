import type { NextConfig } from 'next';
const nextConfig: NextConfig = {
  poweredByHeader: false,
  experimental: {
    serverActions: {
      // Fotos novas chegam convertidas pelo navegador (até 1 MB cada); o
      // formulário limita o envio a 3,5 MB por vez.
      bodySizeLimit: '4mb',
    },
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'http2.mlstatic.com' },
      // Fotos da coleção manual enviadas pelo painel.
      { protocol: 'https', hostname: '*.public.blob.vercel-storage.com' },
    ],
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
              "; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob: https://http2.mlstatic.com; font-src 'self'; connect-src 'self'" +
              (process.env.NODE_ENV === 'development' ? ' ws: wss:' : '') +
              "; frame-ancestors 'none'; base-uri 'self'; form-action 'self' https://auth.mercadolivre.com.br; object-src 'none'",
          },
        ],
      },
    ];
  },
};
export default nextConfig;
