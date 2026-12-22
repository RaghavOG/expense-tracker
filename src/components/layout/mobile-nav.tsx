'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { isActivePath, NAV_LINKS } from '@/components/layout/nav-links';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { cn } from '@/lib/utils';

export function MobileNav() {
  const pathname = usePathname();
  const { openSheet } = useQuickAdd();
  const links = NAV_LINKS.filter((l) => l.mobile);

  const renderLink = ({ href, label, icon: Icon }: (typeof links)[number]) => {
    const active = isActivePath(pathname, href);
    return (
      <Link
        key={href}
        href={href}
        aria-current={active ? 'page' : undefined}
        className={cn(
          'flex h-14 flex-col items-center justify-center gap-1 text-xs font-semibold',
          active ? 'text-primary' : 'text-muted-foreground',
        )}
      >
        <Icon className="h-5 w-5" strokeWidth={active ? 2.5 : 2} />
        {label}
      </Link>
    );
  };

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-50 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden"
      aria-label="Main navigation"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 items-center px-2">
        {links.slice(0, 2).map(renderLink)}
        <button
          type="button"
          onClick={openSheet}
          aria-label="Add expense"
          className="mx-auto -mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-lift ring-4 ring-background transition-transform active:scale-95"
        >
          <Plus className="h-6 w-6" strokeWidth={2.75} />
        </button>
        {links.slice(2).map(renderLink)}
      </div>
    </nav>
  );
}
