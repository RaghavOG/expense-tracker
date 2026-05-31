import { normalizeCategory } from '@/lib/categories';
import { getPersonalSpendAmount } from '@/lib/person-match';
import type { ExpenseRecord } from '@/types/expense';

export function aggregateUserSpendByCategory(
  expenses: ExpenseRecord[],
  person: string,
): Record<string, number> {
  const totals: Record<string, number> = {};

  for (const exp of expenses) {
    const share = getPersonalSpendAmount(exp, person);
    if (share <= 0) continue;
    const cat = normalizeCategory(exp.category);
    totals[cat] = Math.round(((totals[cat] ?? 0) + share) * 100) / 100;
  }

  return totals;
}

export function sumCategories(byCategory: Record<string, number>): number {
  return Math.round(Object.values(byCategory).reduce((s, n) => s + n, 0) * 100) / 100;
}

export function topCategory(byCategory: Record<string, number>): string | null {
  const entries = Object.entries(byCategory);
  if (entries.length === 0) return null;
  entries.sort((a, b) => b[1] - a[1]);
  return entries[0][0];
}

export function percentChange(current: number, previous: number): number | null {
  if (previous <= 0) {
    return current > 0 ? 100 : null;
  }
  return Math.round(((current - previous) / previous) * 1000) / 10;
}
