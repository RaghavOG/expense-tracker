import type { ExpenseCategory } from '@/lib/categories';

export type CategorySpendSetting = {
  category: ExpenseCategory;
  label: string;
  includeInOverall: boolean;
};
