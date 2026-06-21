'use client';

import Link from 'next/link';
import { Settings2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { QuickMerchant } from '@/lib/quick-merchants';

type QuickMerchantGridProps = {
  merchants: QuickMerchant[];
  selectedId?: string;
  onSelect: (merchant: QuickMerchant) => void;
  compact?: boolean;
  showCustomizeLink?: boolean;
};

export function QuickMerchantGrid({
  merchants,
  selectedId,
  onSelect,
  compact,
  showCustomizeLink,
}: QuickMerchantGridProps) {
  return (
    <div className="space-y-3">
      {showCustomizeLink && (
        <div className="flex justify-end">
          <Link
            href="/settings#quick-add"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-primary"
          >
            <Settings2 className="h-3.5 w-3.5" />
            Customize shortcuts
          </Link>
        </div>
      )}
      <div
        className={cn(
          'grid gap-3',
          compact ? 'grid-cols-4' : 'grid-cols-3 sm:grid-cols-4',
        )}
      >
        {merchants.map((m) => {
          const Icon = m.icon;
          const selected = selectedId === m.id;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelect(m)}
              className={cn(
                'flex flex-col items-center gap-2 rounded-xl p-2 transition-transform active:scale-[0.97]',
                selected && 'ring-2 ring-primary ring-offset-2 ring-offset-background',
              )}
            >
              <span
                className={cn(
                  'flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm',
                  m.tileClass,
                )}
              >
                <Icon className="h-6 w-6" strokeWidth={2.25} />
              </span>
              <span className="text-xs font-semibold text-foreground leading-tight text-center">
                {m.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
