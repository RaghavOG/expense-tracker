import type { ExpenseCategory } from '@/lib/categories';

/** Per-user override for a default quick-add merchant. */
export type QuickAddOverride = {
  merchantId: string;
  category?: ExpenseCategory;
  hidden?: boolean;
};

export type QuickAddSettings = {
  overrides: QuickAddOverride[];
};
