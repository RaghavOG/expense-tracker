'use client';

import {
  CATEGORY_GROUPS,
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
} from '@/lib/categories';

type CategoryFilterSelectProps = {
  value: string;
  onChange: (value: string) => void;
  className?: string;
};

export function CategoryFilterSelect({ value, onChange, className }: CategoryFilterSelectProps) {
  const grouped = new Set(CATEGORY_GROUPS.flatMap((g) => g.categories));

  return (
    <select
      className={className ?? 'flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm'}
      value={value}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="">All categories</option>
      {CATEGORY_GROUPS.map((group) => (
        <optgroup key={group.id} label={group.label}>
          {group.categories.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </optgroup>
      ))}
      {EXPENSE_CATEGORIES.filter((c) => !grouped.has(c)).map((cat) => (
        <option key={cat} value={cat}>
          {CATEGORY_LABELS[cat]}
        </option>
      ))}
    </select>
  );
}
