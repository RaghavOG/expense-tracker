'use client';

import { BarChart3, LogOut } from 'lucide-react';
import Link from 'next/link';
import { Logo } from '@/components/layout/logo';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { useLogout } from '@/hooks/use-logout';

/** Mobile top bar; the sidebar takes over from the lg breakpoint. */
export function AppHeader() {
  const logout = useLogout();

  return (
    <header className="flex items-center justify-between gap-3 py-3 lg:hidden">
      <Link href="/">
        <Logo />
      </Link>
      <div className="flex shrink-0 items-center">
        <Button asChild variant="ghost" size="icon">
          <Link href="/charts" aria-label="Charts">
            <BarChart3 className="h-4 w-4" />
          </Link>
        </Button>
        <ThemeToggle />
        <Button type="button" variant="ghost" size="icon" onClick={logout} aria-label="Log out">
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </header>
  );
}
