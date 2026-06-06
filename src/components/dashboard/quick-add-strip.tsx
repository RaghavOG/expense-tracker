'use client';

import Link from 'next/link';
import { QUICK_MERCHANTS } from '@/lib/quick-merchants';

/** Horizontal quick-add strip on home — links to /add?quick=id */
export function QuickAddStrip() {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <h2 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
          Quick add
        </h2>
        <Link href="/add" className="text-xs font-semibold text-primary">
          All →
        </Link>
      </div>
      <div className="flex gap-3 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-none">
        {QUICK_MERCHANTS.map((m) => {
          const Icon = m.icon;
          return (
            <Link
              key={m.id}
              href={`/add?quick=${m.id}`}
              className="flex shrink-0 flex-col items-center gap-1.5 active:scale-[0.97] transition-transform"
            >
              <span
                className={`flex h-14 w-14 items-center justify-center rounded-2xl shadow-sm ${m.tileClass}`}
              >
                <Icon className="h-6 w-6" strokeWidth={2.25} />
              </span>
              <span className="text-[11px] font-semibold">{m.name}</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
