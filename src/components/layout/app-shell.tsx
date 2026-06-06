'use client';

import { usePathname } from 'next/navigation';
import { AppHeader } from '@/components/layout/app-header';
import { MobileNav } from '@/components/layout/mobile-nav';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { selectAuthUser } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import type { SessionUser } from '@/types/session';

type AppShellProps = {
  children: React.ReactNode;
  serverSession: SessionUser | null;
};

/** Mobile-only shell: max 512px, bottom nav safe area */
export function AppShell({ children, serverSession }: AppShellProps) {
  const pathname = usePathname();
  const persistedUser = useAppSelector(selectAuthUser);
  const session = persistedUser ?? serverSession;
  const isHome = pathname === '/';

  return (
    <div className="relative mx-auto flex min-h-[100dvh] w-full max-w-lg flex-col bg-background">
      <div className="flex flex-1 flex-col px-4 pb-24 pt-3">
        {session && !isHome && (
          <AppHeader email={session.email} displayName={session.displayName} />
        )}
        {session && isHome && (
          <div className="mb-2 flex justify-end">
            <ThemeToggle />
          </div>
        )}
        {!session && (
          <div className="mb-3 flex justify-end">
            <ThemeToggle />
          </div>
        )}
        <main className="flex-1">{children}</main>
      </div>
      {session && <MobileNav />}
    </div>
  );
}
