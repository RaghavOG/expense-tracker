import { filterForOverallSpend } from '@/lib/category-spend-settings';
import {
  addDays,
  APP_TIME_ZONE,
  calendarDayKey,
  endOfDay,
  endOfMonth,
  endOfPreviousMonth,
  startOfDay,
  startOfMonth,
  startOfPreviousMonth,
} from '@/lib/expense-dates';
import { formatMonth } from '@/lib/format';
import { getPersonalSpendAmount } from '@/lib/person-match';
import { aggregateByGroup, CATEGORY_COLORS, getCategoryColor, getCategoryLabel, normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import {
  aggregateUserSpendByCategory,
  percentChange,
  sumCategories,
  topCategory,
} from '@/lib/spending';
import { listExpenses, listExpensesForMonth } from '@/server/services/expense.service';
import { getExcludedFromOverallSpend } from '@/server/services/user.service';
import type { ChartPayload } from '@/types/chart';
import type { SpendingStats } from '@/types/insights';
import type { ExpenseRecord } from '@/types/expense';

export async function getMonthlySpendingStats(
  userId: string,
  displayName: string,
  reference: Date = new Date(),
): Promise<SpendingStats> {
  const excluded = await getExcludedFromOverallSpend(userId);

  const [monthRaw, prevRaw] = await Promise.all([
    listExpensesForMonth(userId, startOfMonth(reference), endOfMonth(reference)),
    listExpensesForMonth(userId, startOfPreviousMonth(reference), endOfPreviousMonth(reference)),
  ]);

  const monthExpenses = filterForOverallSpend(monthRaw, excluded);
  const prevExpenses = filterForOverallSpend(prevRaw, excluded);

  const byCategory = aggregateUserSpendByCategory(monthExpenses, displayName);
  const totalSpent = sumCategories(byCategory);
  const prevByCategory = aggregateUserSpendByCategory(prevExpenses, displayName);
  const prevTotal = sumCategories(prevByCategory);

  return {
    person: displayName,
    periodLabel: formatMonth(reference),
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
    if (calendarDayKey(new Date(exp.expenseDate)) !== dayKey) continue;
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
  const end = endOfDay(reference);
  const start = addDays(startOfDay(reference), -(days - 1));

  const excluded = await getExcludedFromOverallSpend(userId);
  const expenses = filterForOverallSpend(
    await listExpenses(userId, { from: start, to: end, limit: 0 }),
    excluded,
  );
  const points: ChartPayload['daily'] = [];

  for (let i = 0; i < days; i++) {
    const d = addDays(start, i);
    const date = calendarDayKey(d);
    const label = d.toLocaleDateString('en-IN', {
      timeZone: APP_TIME_ZONE,
      day: 'numeric',
      month: 'short',
    });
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
