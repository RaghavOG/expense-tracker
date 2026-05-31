'use client';

import type { PersonOption } from '@/types/contact';
import { cn } from '@/lib/utils';

type PersonSelectProps = {
  id?: string;
  value: string;
  onChange: (name: string) => void;
  people: PersonOption[];
  placeholder?: string;
  className?: string;
};

/** Build options: self + linked contacts + legacy names not in list. */
export function buildPersonOptions(
  selfName: string,
  contacts: { name: string }[],
  extraNames: string[] = [],
): PersonOption[] {
  const seen = new Set<string>();
  const options: PersonOption[] = [];

  const add = (name: string, isSelf?: boolean) => {
    const key = name.trim().toLowerCase();
    if (!key || seen.has(key)) return;
    seen.add(key);
    options.push({ name: name.trim(), isSelf });
  };

  if (selfName.trim()) {
    add(selfName.trim(), true);
  }
  for (const c of contacts) {
    add(c.name);
  }
  for (const n of extraNames) {
    add(n);
  }

  return options;
}

export function PersonSelect({
  id,
  value,
  onChange,
  people,
  placeholder = 'Select person',
  className,
}: PersonSelectProps) {
  const hasValue = value.trim().length > 0;
  const valueInList = people.some((p) => p.name === value);

  return (
    <select
      id={id}
      className={cn(
        'flex h-10 w-full rounded-md border border-input bg-background px-3.5 text-base shadow-hairline',
        className,
      )}
      value={hasValue && (valueInList || value) ? value : ''}
      onChange={(e) => onChange(e.target.value)}
    >
      <option value="" disabled>
        {placeholder}
      </option>
      {people.map((p) => (
        <option key={p.name} value={p.name}>
          {p.isSelf ? `${p.name} (you)` : p.name}
        </option>
      ))}
      {hasValue && !valueInList && (
        <option value={value}>{value} (from expense)</option>
      )}
    </select>
  );
}
