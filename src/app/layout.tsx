import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Providers from './providers';

const ibmPlexSans = localFont({
  src: './fonts/ibm-plex-sans.woff2',
  variable: '--font-ibm-plex-sans',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
});

const ibmPlexMono = localFont({
  src: './fonts/ibm-plex-mono.woff2',
  adjustFontFallback: false,
  variable: '--font-ibm-plex-mono',
  weight: '400 700',
  style: 'normal',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'AR-IMMS Command Center',
  description: 'AR-based Infrastructure Monitoring and Maintenance System',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${ibmPlexSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
