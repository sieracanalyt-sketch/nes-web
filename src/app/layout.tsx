import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import { PRODUCT_NAME, PRODUCT_TAGLINE } from '@/shared/brand';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });

export const metadata: Metadata = {
  title: PRODUCT_TAGLINE ? `${PRODUCT_NAME} · ${PRODUCT_TAGLINE}` : PRODUCT_NAME,
  description: 'Núcleos de 6 personas que construyen su proyecto juntas durante 8 semanas.',
};

export const viewport: Viewport = { themeColor: '#0c0d0e', width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" className={inter.variable}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
