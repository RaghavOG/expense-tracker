'use client';

import { LogOut, Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Logo } from '@/components/layout/logo';
import { isActivePath, NAV_LINKS } from '@/components/layout/nav-links';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { ThemeToggle } from '@/components/theme/theme-toggle';
import { Button } from '@/components/ui/button';
import { useLogout } from '@/hooks/use-logout';
import { cn } from '@/lib/utils';

export function Sidebar({ displayName, email }: { displayName: string; email: string }) {
  const pathname = usePathname();
  const { openSheet } = useQuickAdd();
  const logout = useLogout();

  return (
    <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-border px-4 py-6 lg:flex">
      <Link href="/" className="px-2">
        <Logo />
      </Link>

      <Button type="button" className="mt-8 h-11 justify-between" onClick={openSheet}>
        <span className="flex items-center gap-2">
          <Plus className="h-4 w-4" strokeWidth={2.75} />
          Add expense
        </span>
        <kbd className="rounded-md bg-primary-foreground/20 px-1.5 text-xs font-bold">N</kbd>
      </Button>

      <nav aria-label="Main navigation" className="mt-6 space-y-1">
        {NAV_LINKS.map(({ href, label, icon: Icon }) => {
          const active = isActivePath(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex h-11 items-center gap-3 rounded-xl px-3 text-sm font-semibold transition-colors',
                active
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:bg-muted hover:text-foreground',
              )}
            >
              <Icon className="h-[18px] w-[18px]" strokeWidth={2.25} />
              {label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex items-center gap-1 border-t border-border pt-4">
        <div className="min-w-0 flex-1 px-2">
          <p className="truncate text-sm font-semibold">{displayName}</p>
          <p className="truncate text-xs text-muted-foreground">{email}</p>
        </div>
        <ThemeToggle />
        <Button type="button" variant="ghost" size="icon" aria-label="Log out" onClick={logout}>
          <LogOut className="h-4 w-4" />
        </Button>
      </div>
    </aside>
  );
}
