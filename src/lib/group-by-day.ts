import { calendarDayKey } from '@/lib/expense-dates';
import { formatGroupDateHeader } from '@/lib/format';
import type { ExpenseRecord } from '@/types/expense';

/** Groups by the day the money was spent, newest day first. */
export function groupByDay(expenses: ExpenseRecord[]) {
  const days = new Map<string, ExpenseRecord[]>();
  for (const e of expenses) {
    const key = calendarDayKey(new Date(e.expenseDate));
    days.set(key, [...(days.get(key) ?? []), e]);
  }
  return [...days.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([key, items]) => ({
      key,
      label: formatGroupDateHeader(new Date(items[0].expenseDate)),
      items,
      total: Math.round(items.reduce((s, e) => s + e.totalAmount, 0) * 100) / 100,
    }));
}
