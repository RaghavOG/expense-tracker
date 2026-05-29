import type { BudgetAlert } from '@/types/budget';

export type SpendingStats = {
  person: string;
  periodLabel: string;
  totalSpent: number;
  byCategory: Record<string, number>;
  expenseCount: number;
  topCategory: string | null;
  vsLastMonthPercent: number | null;
};

export type InsightResult = {
  summary: string;
  warnings: string[];
  trends: string[];
};

export type InsightsPayload = {
  stats: SpendingStats;
  budgetAlerts: BudgetAlert[];
  insights: InsightResult;
};
