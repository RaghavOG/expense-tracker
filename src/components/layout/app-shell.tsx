'use client';

import { AppHeader } from '@/components/layout/app-header';
import { MobileNav } from '@/components/layout/mobile-nav';
import { PublicShell } from '@/components/layout/public-shell';
import { Sidebar } from '@/components/layout/sidebar';
import { QuickAddProvider } from '@/components/quick-add/quick-add-provider';
import { selectAuthUser } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import type { SessionUser } from '@/types/session';

type AppShellProps = {
  children: React.ReactNode;
  serverSession: SessionUser | null;
};

export function AppShell({ children, serverSession }: AppShellProps) {
  const storedUser = useAppSelector(selectAuthUser);
  // The cookie decides who is signed in. The browser-stored copy can be stale or belong to a
  // previous account, so it may only refresh the name of the same user.
  const user =
    serverSession && storedUser?.userId === serverSession.userId ? storedUser : serverSession;

  if (!user) return <PublicShell>{children}</PublicShell>;

  return (
    <QuickAddProvider selfName={user.displayName}>
      <div className="mx-auto flex w-full max-w-7xl">
        <Sidebar displayName={user.displayName} email={user.email} />
        <div className="flex min-h-dvh min-w-0 flex-1 flex-col px-4 pb-28 sm:px-6 lg:px-10 lg:pb-12 lg:pt-8">
          <AppHeader />
          <main className="mx-auto w-full max-w-xl flex-1 lg:max-w-5xl">{children}</main>
        </div>
      </div>
      <MobileNav />
    </QuickAddProvider>
  );
}
