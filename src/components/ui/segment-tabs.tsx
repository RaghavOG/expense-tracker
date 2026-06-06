'use client';

import { cn } from '@/lib/utils';

type SegmentOption<T extends string> = {
  value: T;
  label: string;
};

type SegmentTabsProps<T extends string> = {
  options: SegmentOption<T>[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

/** Mobile category tabs — DESIGN.md category-tab / category-tab-active */
export function SegmentTabs<T extends string>({
  options,
  value,
  onChange,
  className,
}: SegmentTabsProps<T>) {
  return (
    <div
      className={cn(
        'flex gap-1 rounded-xl border border-border bg-muted/50 p-1',
        className,
      )}
      role="tablist"
    >
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <button
            key={opt.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(opt.value)}
            className={cn(
              'flex-1 rounded-lg px-3 py-2.5 text-sm font-semibold transition-all touch-target active:scale-[0.98]',
              active
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground',
            )}
          >
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
