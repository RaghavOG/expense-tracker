import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { AppHeader } from '@/components/layout/app-header';
import { MobileNav } from '@/components/layout/mobile-nav';
import { ThemeProvider } from '@/components/theme/theme-provider';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { ToastProvider } from '@/components/ui/toast';
import { getSessionUser } from '@/lib/auth/server-session';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Agentic Expense Tracker',
  description: 'Track personal and shared expenses with AI-assisted entry.',
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await getSessionUser();

  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <body className={`${inter.className} min-h-screen bg-background text-foreground antialiased`}>
        <ThemeProvider>
          <ToastProvider>
            <div className="mx-auto min-h-screen max-w-lg pb-20 px-4 pt-4">
              {session ? (
                <AppHeader email={session.email} displayName={session.displayName} />
              ) : (
                <div className="flex justify-end mb-2">
                  <ThemeToggle />
                </div>
              )}
              {children}
            </div>
            {session && <MobileNav />}
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
