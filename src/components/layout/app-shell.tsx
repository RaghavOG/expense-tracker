'use client';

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

export function AppShell({ children, serverSession }: AppShellProps) {
  const persistedUser = useAppSelector(selectAuthUser);
  const session = persistedUser ?? serverSession;

  return (
    <div className="mx-auto min-h-screen max-w-lg pb-20 px-4 pt-4">
      {session ? (
        <AppHeader email={session.email} displayName={session.displayName} />
      ) : (
        <div className="flex justify-end mb-2">
          <ThemeToggle />
        </div>
      )}
      {children}
      {session && <MobileNav />}
    </div>
  );
}
