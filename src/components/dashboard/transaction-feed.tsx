import Link from 'next/link';
import { ExpenseGroup, ExpenseRow } from '@/components/expenses/expense-row';
import { getCachedSession } from '@/lib/auth/cached-session';
import { groupByDay } from '@/lib/group-by-day';
import { getHomeDashboard } from '@/server/services/dashboard.service';
import type { ExpenseRecord } from '@/types/expense';

const HOME_LIMIT = 12;

export async function TransactionFeed() {
  const session = await getCachedSession();
  if (!session) return null;

  let expenses: ExpenseRecord[];
  try {
    ({ recentExpenses: expenses } = await getHomeDashboard(session.userId, session.displayName));
  } catch {
    // BalanceHero already tells the user the data could not be loaded.
    return null;
  }

  if (expenses.length === 0) {
    return (
      <section className="rounded-2xl border border-dashed border-border p-8 text-center">
        <h2 className="font-bold">No expenses yet</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Type “chai 20” in the box above and press Enter. That’s the whole thing.
        </p>
      </section>
    );
  }

  return (
    <section className="space-y-4">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-bold">Recent</h2>
        <Link href="/expenses" className="text-sm font-semibold text-primary">
          See all
        </Link>
      </div>
      {groupByDay(expenses.slice(0, HOME_LIMIT)).map((day) => (
        <ExpenseGroup key={day.key} title={day.label}>
          {day.items.map((e) => (
            <li key={e.id}>
              <ExpenseRow expense={e} selfName={session.displayName} />
            </li>
          ))}
        </ExpenseGroup>
      ))}
    </section>
  );
}
