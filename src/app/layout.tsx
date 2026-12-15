import type { Metadata, Viewport } from 'next';
import { Header, Footer } from '@/components/shell';
import { site, isIndexable } from '@/lib/site';
import './globals.css';
export const viewport: Viewport = {
  themeColor: '#09090c',
  colorScheme: 'dark',
};
export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: {
    default: 'BunkerPOP — Vista sua identidade',
    template: '%s | BunkerPOP',
  },
  description: site.description,
  robots: { index: isIndexable(), follow: isIndexable() },
  openGraph: {
    type: 'website',
    locale: 'pt_BR',
    siteName: site.name,
    title: 'BunkerPOP — Vista sua identidade',
    description: site.description,
    images: ['/opengraph-image'],
  },
  twitter: { card: 'summary_large_image' },
};
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>
        <a className="skip-link" href="#conteudo">
          Pular para o conteúdo
        </a>
        <Header />
        <main id="conteudo">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
