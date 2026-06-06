import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { filterForOverallSpend } from '@/lib/category-spend-settings';
import { getSessionUser } from '@/lib/auth/server-session';
import {
  endOfDay,
  endOfMonth,
  isDateInRange,
  startOfDay,
  startOfMonth,
} from '@/lib/expense-dates';
import { formatCurrency } from '@/lib/format';
import { connectDB } from '@/server/db';
import { listExpenses, sumUserShare } from '@/server/services/expense.service';
import { listIncome, sumIncome } from '@/server/services/income.service';
import { getExcludedFromOverallSpend } from '@/server/services/user.service';

export async function BalanceHero() {
  let monthlySpend = 0;
  let monthlyIncome = 0;
  let dailySpend = 0;
  let displayName = '';

  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;
    displayName = session.displayName;

    const now = new Date();
    const excluded = await getExcludedFromOverallSpend(session.userId);
    const all = await listExpenses(session.userId, { limit: 500 });

    const inMonth = filterForOverallSpend(
      all.filter((e) =>
        isDateInRange(new Date(e.expenseDate), startOfMonth(now), endOfMonth(now)),
      ),
      excluded,
    );
    const inToday = filterForOverallSpend(
      all.filter((e) =>
        isDateInRange(new Date(e.expenseDate), startOfDay(now), endOfDay(now)),
      ),
      excluded,
    );

    monthlySpend = sumUserShare(inMonth, session.displayName);
    monthlyIncome = sumIncome(
      await listIncome(session.userId, {
        from: startOfMonth(now),
        to: endOfMonth(now),
      }),
    );
    dailySpend = sumUserShare(inToday, session.displayName);
  } catch {
    return null;
  }

  const net = Math.round((monthlyIncome - monthlySpend) * 100) / 100;
  const monthLabel = new Date().toLocaleDateString('en-IN', {
    month: 'long',
    year: 'numeric',
  });

  return (
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-muted-foreground">{monthLabel}</p>
          <h1 className="text-xl font-bold tracking-tight">
            Hey, {displayName.split(' ')[0]}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button asChild size="sm" variant="secondary" className="rounded-xl font-semibold">
            <Link href="/add?mode=income">
              <ArrowDownLeft className="h-4 w-4 mr-1 text-income" />
              Income
            </Link>
          </Button>
          <Button asChild size="sm" className="rounded-xl font-semibold shadow-sm">
            <Link href="/add">
              <Plus className="h-4 w-4 mr-1" />
              Expense
            </Link>
          </Button>
        </div>
      </div>

      <div className="rounded-2xl bg-card p-5 shadow-card border border-border/60">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Net balance this month
        </p>
        <p
          className={`mt-1 text-4xl font-bold tracking-tight ${
            net >= 0 ? 'text-foreground' : 'text-expense'
          }`}
        >
          {net >= 0 ? '+' : ''}
          {formatCurrency(net)}
        </p>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-income/10 p-3">
            <div className="flex items-center gap-1.5 text-income">
              <ArrowDownLeft className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase">Income</span>
            </div>
            <p className="mt-1 text-lg font-bold text-income">{formatCurrency(monthlyIncome)}</p>
          </div>
          <div className="rounded-xl bg-expense/10 p-3">
            <div className="flex items-center gap-1.5 text-expense">
              <ArrowUpRight className="h-4 w-4" />
              <span className="text-xs font-semibold uppercase">Spent</span>
            </div>
            <p className="mt-1 text-lg font-bold text-expense">{formatCurrency(monthlySpend)}</p>
          </div>
        </div>

        <p className="mt-4 text-xs text-muted-foreground">
          Today: <span className="font-semibold text-foreground">{formatCurrency(dailySpend)}</span>{' '}
          spent
        </p>
      </div>
    </section>
  );
}
