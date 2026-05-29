import { EXPENSE_CATEGORIES, normalizeCategory, type ExpenseCategory } from '@/lib/categories';

/** Categories excluded from dashboard totals, charts, and "all spending" budgets. */
export function isIncludedInOverallSpend(
  category: string,
  excluded: readonly string[],
): boolean {
  if (excluded.length === 0) return true;
  return !excluded.includes(normalizeCategory(category));
}

export function filterForOverallSpend<T extends { category: string }>(
  expenses: T[],
  excluded: readonly string[],
): T[] {
  if (excluded.length === 0) return expenses;
  return expenses.filter((e) => isIncludedInOverallSpend(e.category, excluded));
}

export function sanitizeExcludedCategories(categories: string[]): ExpenseCategory[] {
  const allowed = new Set<string>(EXPENSE_CATEGORIES);
  const seen = new Set<ExpenseCategory>();
  const result: ExpenseCategory[] = [];

  for (const raw of categories) {
    const cat = normalizeCategory(raw);
    if (!allowed.has(cat) || seen.has(cat)) continue;
    seen.add(cat);
    result.push(cat);
  }

  return result;
}
