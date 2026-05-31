'use client';

import {
  CATEGORY_GROUPS,
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from '@/lib/categories';

type CategorySelectProps = {
  id?: string;
  value: string;
  onChange: (value: ExpenseCategory) => void;
  className?: string;
};

export function CategorySelect({ id, value, onChange, className }: CategorySelectProps) {
  const grouped = new Set(CATEGORY_GROUPS.flatMap((g) => g.categories));
  const ungrouped = EXPENSE_CATEGORIES.filter((c) => !grouped.has(c));

  return (
    <select
      id={id}
      className={
        className ??
        'flex h-10 w-full rounded-md border border-input bg-background px-3.5 text-base shadow-hairline'
      }
      value={value}
      onChange={(e) => onChange(e.target.value as ExpenseCategory)}
    >
      {CATEGORY_GROUPS.map((group) => (
        <optgroup key={group.id} label={group.label}>
          {group.categories.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </optgroup>
      ))}
      {ungrouped.length > 0 && (
        <optgroup label="Other">
          {ungrouped.map((cat) => (
            <option key={cat} value={cat}>
              {CATEGORY_LABELS[cat]}
            </option>
          ))}
        </optgroup>
      )}
    </select>
  );
}
