import { filterForOverallSpend } from '@/lib/category-spend-settings';
import { isDateInRange, startOfMonth, endOfMonth, startOfDay, endOfDay } from '@/lib/expense-dates';
import { getPersonalSpendAmount } from '@/lib/person-match';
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

  const allExpenses = await listExpenses(userId, { limit: 500 });
  const monthExpenses = filterForOverallSpend(
    allExpenses.filter((e) =>
      isDateInRange(new Date(e.expenseDate), startOfMonth(reference), endOfMonth(reference)),
    ),
    excluded,
  );

  const prevExpenses = filterForOverallSpend(
    allExpenses.filter((e) =>
      isDateInRange(
        new Date(e.expenseDate),
        startOfPreviousMonth(reference),
        endOfPreviousMonth(reference),
      ),
    ),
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
    expenseCount: monthExpenses.filter(
      (e) => getPersonalSpendAmount(e, displayName) > 0,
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
    const d = new Date(exp.expenseDate);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    if (key !== dayKey) continue;
    sum += getPersonalSpendAmount(exp, person);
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
    (await listExpenses(userId, { limit: 500 })).filter((e) =>
      isDateInRange(new Date(e.expenseDate), start, end),
    ),
    excluded,
  );
  const points: ChartPayload['daily'] = [];

  for (let i = 0; i < days; i++) {
    const d = new Date(start);
    d.setDate(start.getDate() + i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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
