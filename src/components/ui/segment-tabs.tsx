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
        'flex gap-1 rounded-md border border-hairline bg-background p-1',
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
              'flex-1 rounded-md px-3 py-2 text-sm font-medium transition-colors touch-target',
              active
                ? 'bg-card text-foreground shadow-hairline'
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
