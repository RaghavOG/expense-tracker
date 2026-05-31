import { filterForOverallSpend } from '@/lib/category-spend-settings';
import { aggregateByGroup, CATEGORY_COLORS, getCategoryColor, getCategoryLabel, normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import {
  aggregateUserSpendByCategory,
  percentChange,
  sumCategories,
  topCategory,
} from '@/lib/spending';
import { listExpenses } from '@/server/services/expense.service';
import { getExcludedFromOverallSpend } from '@/server/services/user.service';
import type { ChartPayload } from '@/types/chart';
import type { SpendingStats } from '@/types/insights';
import type { ExpenseRecord } from '@/types/expense';

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

function endOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
}

function startOfPreviousMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth() - 1, 1);
}

function endOfPreviousMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 0, 23, 59, 59, 999);
}

function monthLabel(d: Date): string {
  return d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
}

export async function getMonthlySpendingStats(
  userId: string,
  displayName: string,
  reference: Date = new Date(),
): Promise<SpendingStats> {
  const excluded = await getExcludedFromOverallSpend(userId);

  const monthExpenses = filterForOverallSpend(
    await listExpenses(userId, {
      from: startOfMonth(reference),
      to: endOfMonth(reference),
    }),
    excluded,
  );

  const prevExpenses = filterForOverallSpend(
    await listExpenses(userId, {
      from: startOfPreviousMonth(reference),
      to: endOfPreviousMonth(reference),
    }),
    excluded,
  );

  const byCategory = aggregateUserSpendByCategory(monthExpenses, displayName);
  const totalSpent = sumCategories(byCategory);
  const prevByCategory = aggregateUserSpendByCategory(prevExpenses, displayName);
  const prevTotal = sumCategories(prevByCategory);

  return {
    person: displayName,
    periodLabel: monthLabel(reference),
    totalSpent,
    byCategory,
    expenseCount: monthExpenses.filter((e) =>
      e.splits.some((s) => s.person === displayName && s.amount > 0),
    ).length,
    topCategory: topCategory(byCategory),
    vsLastMonthPercent: percentChange(totalSpent, prevTotal),
  };
}

function sumUserShareFromRecords(
  expenses: ExpenseRecord[],
  person: string,
  dayKey: string,
): number {
  let sum = 0;
  for (const exp of expenses) {
    const key = new Date(exp.expenseDate).toISOString().slice(0, 10);
    if (key !== dayKey) continue;
    sum += exp.splits.find((s) => s.person === person)?.amount ?? 0;
  }
  return Math.round(sum * 100) / 100;
}

export async function getDailySpendingSeries(
  userId: string,
  displayName: string,
  days = 14,
  reference: Date = new Date(),
): Promise<ChartPayload['daily']> {
  const end = new Date(reference);
  end.setHours(23, 59, 59, 999);
  const start = new Date(reference);
  start.setDate(start.getDate() - (days - 1));
  start.setHours(0, 0, 0, 0);

  const excluded = await getExcludedFromOverallSpend(userId);
  const expenses = filterForOverallSpend(
    await listExpenses(userId, { from: start, to: end }),
    excluded,
  );
  const points: ChartPayload['daily'] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const date = d.toISOString().slice(0, 10);
    const label = d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
    points.push({
      date,
      label,
      amount: sumUserShareFromRecords(expenses, displayName, date),
    });
  }

  return points;
}

export async function getChartPayload(
  userId: string,
  displayName: string,
  dailyDays = 14,
): Promise<ChartPayload> {
  const stats = await getMonthlySpendingStats(userId, displayName);
  const daily = await getDailySpendingSeries(userId, displayName, dailyDays);

  const byCategory = Object.entries(stats.byCategory)
    .filter(([, amount]) => amount > 0)
    .map(([category, amount]) => {
      const cat = normalizeCategory(category);
      return {
        category: cat,
        label: getCategoryLabel(cat),
        amount,
        color: getCategoryColor(cat),
      };
    })
    .sort((a, b) => b.amount - a.amount);

  const byGroup = aggregateByGroup(stats.byCategory)
    .filter((g) => g.amount > 0)
    .map((g) => ({
      groupId: g.groupId,
      label: g.label,
      amount: g.amount,
      color: CATEGORY_COLORS[g.categories[0] as ExpenseCategory],
    }))
    .sort((a, b) => b.amount - a.amount);

  return {
    periodLabel: stats.periodLabel,
    totalSpent: stats.totalSpent,
    byCategory,
    byGroup,
    daily,
  };
}
