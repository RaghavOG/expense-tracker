/** Canonical expense categories — single source of truth */

export const EXPENSE_CATEGORIES = [
  'daily_travel',
  'special_travel',
  'canteen',
  'online_food',
  'offline_food',
  'fruit',
  'gifts',
  'family',
  'long_term_spend',
  'short_term_daily',
  'meds',
  'rent_home',
  'electricity',
  'misc',
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  daily_travel: 'Daily travel',
  special_travel: 'Special travel',
  canteen: 'Canteen',
  online_food: 'Online food',
  offline_food: 'Offline food',
  fruit: 'Fruit',
  gifts: 'Gifts',
  family: 'Family',
  long_term_spend: 'Long-term spend',
  short_term_daily: 'Short-term / daily needs',
  meds: 'Medicines',
  rent_home: 'Home rent',
  electricity: 'Electricity',
  misc: 'Miscellaneous',
};

export const CATEGORY_COLORS: Record<ExpenseCategory, string> = {
  daily_travel: '#3b82f6',
  special_travel: '#2563eb',
  canteen: '#06b6d4',
  online_food: '#f97316',
  offline_food: '#ea580c',
  fruit: '#84cc16',
  gifts: '#ec4899',
  family: '#a855f7',
  long_term_spend: '#6366f1',
  short_term_daily: '#14b8a6',
  meds: '#ef4444',
  rent_home: '#78716c',
  electricity: '#eab308',
  misc: '#94a3b8',
};

export const CATEGORY_GROUPS: Array<{
  id: string;
  label: string;
  categories: ExpenseCategory[];
}> = [
  {
    id: 'travel',
    label: 'Travel',
    categories: ['daily_travel', 'special_travel'],
  },
  {
    id: 'food',
    label: 'Food & dining',
    categories: ['canteen', 'online_food', 'offline_food', 'fruit'],
  },
  {
    id: 'home',
    label: 'Home & utilities',
    categories: ['rent_home', 'electricity'],
  },
  {
    id: 'health',
    label: 'Health',
    categories: ['meds'],
  },
  {
    id: 'personal',
    label: 'Personal & family',
    categories: ['gifts', 'family'],
  },
  {
    id: 'spending',
    label: 'Other spending',
    categories: ['long_term_spend', 'short_term_daily', 'misc'],
  },
];

const LEGACY_CATEGORY_MAP: Record<string, ExpenseCategory> = {
  food: 'offline_food',
  travel: 'daily_travel',
  rent: 'rent_home',
  personal: 'short_term_daily',
};

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return (EXPENSE_CATEGORIES as readonly string[]).includes(value);
}

export function normalizeCategory(value: string): ExpenseCategory {
  if (isExpenseCategory(value)) return value;
  const key = value.trim().toLowerCase();
  // CSV exports carry labels ("Online food"), so an export must import back unchanged.
  const byLabel = EXPENSE_CATEGORIES.find((c) => CATEGORY_LABELS[c].toLowerCase() === key);
  return byLabel ?? LEGACY_CATEGORY_MAP[key] ?? 'misc';
}

export function getCategoryLabel(category: string): string {
  const key = normalizeCategory(category);
  return CATEGORY_LABELS[key];
}

export function getCategoryColor(category: string): string {
  const key = normalizeCategory(category);
  return CATEGORY_COLORS[key];
}

export function aggregateByGroup(
  byCategory: Record<string, number>,
): Array<{ groupId: string; label: string; amount: number; categories: ExpenseCategory[] }> {
  return CATEGORY_GROUPS.map((group) => ({
    groupId: group.id,
    label: group.label,
    categories: group.categories,
    amount: Math.round(
      group.categories.reduce((sum, cat) => sum + (byCategory[cat] ?? 0), 0) * 100,
    ) / 100,
  })).filter((g) => g.amount > 0);
}
