import type { Metadata, Viewport } from 'next';
import { Manrope } from 'next/font/google';
import { AppShell } from '@/components/layout/app-shell';
import { StoreProvider } from '@/components/providers/store-provider';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ToastProvider } from '@/components/ui/toast';
import { getSessionUser } from '@/lib/auth/server-session';
import { OWNER, SITE_DESCRIPTION, SITE_NAME, SITE_TITLE, SITE_URL } from '@/lib/site';
import './globals.css';

const sans = Manrope({
  subsets: ['latin', 'latin-ext'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: SITE_TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [OWNER],
  creator: OWNER.name,
  formatDetection: { telephone: false },
  appleWebApp: { capable: true, title: 'Expenses', statusBarStyle: 'default' },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'en_IN',
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: '/',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F6FA' },
    { media: '(prefers-color-scheme: dark)', color: '#0C0D13' },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionUser();

  return (
    <html lang="en-IN" className={sans.variable} suppressHydrationWarning>
      <body className="font-sans bg-background text-foreground antialiased">
        <StoreProvider>
          <ThemeProvider>
            <ToastProvider>
              <AppShell serverSession={session}>{children}</AppShell>
            </ToastProvider>
          </ThemeProvider>
        </StoreProvider>
      </body>
    </html>
  );
}
