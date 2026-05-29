'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, PlusCircle, List, Scale, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';

const links = [
  { href: '/', label: 'Home', icon: Home },
  { href: '/charts', label: 'Charts', icon: BarChart3 },
  { href: '/add', label: 'Add', icon: PlusCircle },
  { href: '/expenses', label: 'List', icon: List },
  { href: '/balances', label: 'Owe', icon: Scale },
  { href: '/settings', label: 'More', icon: Settings },
];

export function MobileNav() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-card/95 shadow-[0_-4px_20px_rgba(0,0,0,0.08)] backdrop-blur-md dark:shadow-[0_-4px_20px_rgba(0,0,0,0.35)]">
      <div className="mx-auto flex max-w-lg items-center justify-between px-1 py-2 safe-area-pb">
        {links.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 rounded-lg px-1 py-1.5 text-[10px] font-medium transition-colors',
                active
                  ? 'text-foreground bg-accent'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <Icon className={cn('h-5 w-5', active && 'stroke-[2.5]')} />
              {label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
