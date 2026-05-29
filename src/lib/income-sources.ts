export const INCOME_SOURCES = [
  'salary',
  'freelance',
  'business',
  'investment',
  'gift',
  'refund',
  'other',
] as const;

export type IncomeSource = (typeof INCOME_SOURCES)[number];

export const INCOME_SOURCE_LABELS: Record<IncomeSource, string> = {
  salary: 'Salary',
  freelance: 'Freelance',
  business: 'Business',
  investment: 'Investment / interest',
  gift: 'Gift',
  refund: 'Refund',
  other: 'Other',
};

export function isIncomeSource(value: string): value is IncomeSource {
  return (INCOME_SOURCES as readonly string[]).includes(value);
}

export function normalizeIncomeSource(value: string): IncomeSource {
  return isIncomeSource(value) ? value : 'other';
}
