'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, PlusCircle, List, Scale, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/charts', label: 'Charts', icon: BarChart3 },
  { href: '/add', label: 'Add', icon: PlusCircle, accent: true },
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
      <div className="mx-auto flex max-w-lg items-end justify-between gap-0.5 px-1 pt-1.5 pb-2 safe-area-pb">
        {links.map(({ href, label, icon: Icon, accent }) => {
          const active = pathname === href;
          const isAdd = accent === true;

          if (isAdd) {
            return (
              <Link
                key={href}
                href={href}
                className="relative -mt-4 flex flex-1 flex-col items-center gap-0.5"
                aria-label="Add expense or income"
              >
                <span
                  className={cn(
                    'flex h-12 w-12 items-center justify-center rounded-full shadow-soft transition-colors touch-target',
                    active
                      ? 'bg-primary-active text-primary-foreground'
                      : 'bg-primary text-primary-foreground',
                  )}
                >
                  <Icon className="h-6 w-6" strokeWidth={2.25} />
                </span>
                <span
                  className={cn(
                    'text-[10px] font-medium',
                    active ? 'text-primary' : 'text-muted-foreground',
                  )}
                >
                  {label}
                </span>
              </Link>
            );
          }

          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 rounded-md px-1 py-2 text-[10px] font-medium transition-colors touch-target',
                active
                  ? 'bg-card text-foreground'
                  : 'text-muted-foreground',
              )}
            >
              <Icon className={cn('h-5 w-5', active && 'stroke-[2.25]')} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
