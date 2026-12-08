import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Manrope, Pinyon_Script } from 'next/font/google';
import { SITE_NAME, SITE_URL } from '@/lib/site';
import Script from 'next/script';
import { themeInitScript } from '@/lib/theme';
import './globals.css';

const cormorant = Cormorant_Garamond({ subsets: ['latin'], weight: ['400', '500', '600'], style: ['normal', 'italic'], variable: '--font-cormorant', display: 'swap' });
const manrope = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const pinyon = Pinyon_Script({ subsets: ['latin'], weight: '400', variable: '--font-pinyon', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Lumora Events | Luxury Wedding & Event Planners', template: `%s | ${SITE_NAME}` },
  description: 'Design-led planning for weddings, corporate events, conferences and private celebrations.',
  applicationName: SITE_NAME,
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    images: [{ url: '/images/events/chandelier-dinner-hall.webp', width: 2000, height: 1333, alt: 'Ballroom with crystal chandeliers styled for a reception' }],
  },
  twitter: { card: 'summary_large_image' },
  robots: { index: true, follow: true },
  icons: { icon: '/icon.svg' },
};

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#fbf8f1' },
    { media: '(prefers-color-scheme: dark)', color: '#0a0a0b' },
  ],
  colorScheme: 'dark light',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // suppressHydrationWarning: the inline script sets the theme class before React hydrates.
    <html lang="en" className={`${cormorant.variable} ${manrope.variable} ${pinyon.variable}`} suppressHydrationWarning data-scroll-behavior="smooth">
      <body>
        {/* beforeInteractive: injected into <head> and run before hydration, so there is no theme flash. */}
        <Script id="theme-init" strategy="beforeInteractive">{themeInitScript}</Script>
        {children}
      </body>
    </html>
  );
}
