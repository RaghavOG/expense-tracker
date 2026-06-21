'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, Plus, List, Scale, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/charts', label: 'Charts', icon: BarChart3 },
  { href: '/add', label: 'Add', icon: Plus, accent: true },
  { href: '/expenses', label: 'List', icon: List },
  { href: '/balances', label: 'Owe', icon: Scale },
  { href: '/settings', label: 'More', icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav
      className="fixed bottom-0 left-0 right-0 z-50 border-t border-hairline bg-background/95 backdrop-blur-md"
      aria-label="Main navigation"
    >
      <div className="mx-auto grid max-w-lg grid-cols-6 items-center px-1 py-1.5 safe-area-pb">
        {links.map(({ href, label, icon: Icon, accent }) => {
          const active = pathname === href || (href !== '/' && pathname.startsWith(href));
          const isAdd = accent === true;

          return (
            <Link
              key={href}
              href={href}
              aria-label={isAdd ? 'Add expense or income' : label}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 py-1.5 min-w-0',
                active && !isAdd && 'text-foreground',
                !active && !isAdd && 'text-muted-foreground',
              )}
            >
              {isAdd ? (
                <span
                  className={cn(
                    'flex h-9 w-9 items-center justify-center rounded-full transition-colors touch-target',
                    active
                      ? 'bg-primary text-primary-foreground shadow-sm'
                      : 'bg-primary/90 text-primary-foreground',
                  )}
                >
                  <Icon className="h-5 w-5" strokeWidth={2.5} />
                </span>
              ) : (
                <Icon
                  className={cn('h-5 w-5', active && 'stroke-[2.25] text-primary')}
                  strokeWidth={active ? 2.25 : 2}
                />
              )}
              <span
                className={cn(
                  'text-[10px] font-medium leading-none truncate max-w-full px-0.5',
                  (active || isAdd) && 'text-primary',
                  !active && !isAdd && 'text-muted-foreground',
                )}
              >
                {label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
