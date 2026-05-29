import type { ExpenseCategory } from '@/lib/constants';

export type BudgetPeriod = 'monthly';

export type BudgetRecord = {
  id: string;
  userId: string;
  category: ExpenseCategory | 'all';
  limitAmount: number;
  period: BudgetPeriod;
};

export type BudgetAlert = {
  category: string;
  limitAmount: number;
  spent: number;
  percentUsed: number;
  level: 'ok' | 'warning' | 'exceeded';
  message: string;
};
