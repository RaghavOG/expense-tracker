import { cache } from 'react';
import { filterForOverallSpend } from '@/lib/category-spend-settings';
import {
  endOfDay,
  endOfMonth,
  isDateInRange,
  startOfDay,
  startOfMonth,
} from '@/lib/expense-dates';
import { connectDB } from '@/server/db';
import { listExpensesForMonth, listRecentExpenses, sumUserShare } from '@/server/services/expense.service';
import { listIncome, sumIncome } from '@/server/services/income.service';
import { getExcludedFromOverallSpend } from '@/server/services/user.service';
import type { ExpenseRecord } from '@/types/expense';

export type HomeDashboardData = {
  displayName: string;
  monthlySpend: number;
  monthlyIncome: number;
  dailySpend: number;
  netMonth: number;
  recentExpenses: ExpenseRecord[];
  monthExpenses: ExpenseRecord[];
  excluded: string[];
};

/** One parallel DB round-trip for the whole home screen (React cache = deduped per request). */
export const getHomeDashboard = cache(
  async (userId: string, displayName: string): Promise<HomeDashboardData> => {
    await connectDB();
    const now = new Date();
    const monthStart = startOfMonth(now);
    const monthEnd = endOfMonth(now);

    const [recentExpenses, monthExpenses, monthIncomeList, excluded] = await Promise.all([
      listRecentExpenses(userId, 25),
      listExpensesForMonth(userId, monthStart, monthEnd),
      listIncome(userId, { from: monthStart, to: monthEnd, limit: 50 }),
      getExcludedFromOverallSpend(userId),
    ]);

    const inMonth = filterForOverallSpend(monthExpenses, excluded);
    const inToday = filterForOverallSpend(
      monthExpenses.filter((e) =>
        isDateInRange(new Date(e.expenseDate), startOfDay(now), endOfDay(now)),
      ),
      excluded,
    );

    const monthlySpend = sumUserShare(inMonth, displayName);
    const monthlyIncome = sumIncome(monthIncomeList);
    const dailySpend = sumUserShare(inToday, displayName);

    return {
      displayName,
      monthlySpend,
      monthlyIncome,
      dailySpend,
      netMonth: Math.round((monthlyIncome - monthlySpend) * 100) / 100,
      recentExpenses,
      monthExpenses: inMonth,
      excluded,
    };
  },
);
