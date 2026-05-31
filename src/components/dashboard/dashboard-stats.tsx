import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { filterForOverallSpend, isIncludedInOverallSpend } from '@/lib/category-spend-settings';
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
import {
  getExcludedFromOverallSpend,
  getMonthlyIncomeTarget,
} from '@/server/services/user.service';

export async function DashboardStats() {
  let daily = 0;
  let monthlySpend = 0;
  let monthlyIncome = 0;
  let incomeTarget = 0;
  let count = 0;
  let dbError: string | null = null;
  let categoryFilterWarning = false;

  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const now = new Date();
    const excluded = await getExcludedFromOverallSpend(session.userId);
    const allExpenses = await listExpenses(session.userId, { limit: 500 });

    const inMonth = allExpenses.filter((e) =>
      isDateInRange(new Date(e.expenseDate), startOfMonth(now), endOfMonth(now)),
    );
    const inToday = allExpenses.filter((e) =>
      isDateInRange(new Date(e.expenseDate), startOfDay(now), endOfDay(now)),
    );

    const todayExpenses = filterForOverallSpend(inToday, excluded);
    const monthExpenses = filterForOverallSpend(inMonth, excluded);

    if (inMonth.length > 0 && monthExpenses.length === 0) {
      categoryFilterWarning = inMonth.some((e) => !isIncludedInOverallSpend(e.category, excluded));
    }

    const monthIncomeList = await listIncome(session.userId, {
      from: startOfMonth(now),
      to: endOfMonth(now),
    });

    daily = sumUserShare(todayExpenses, session.displayName);
    monthlySpend = sumUserShare(monthExpenses, session.displayName);
    monthlyIncome = sumIncome(monthIncomeList);
    incomeTarget = await getMonthlyIncomeTarget(session.userId);
    count = allExpenses.length;
  } catch (e) {
    dbError = e instanceof Error ? e.message : 'Database unavailable';
  }

  const netMonth = Math.round((monthlyIncome - monthlySpend) * 100) / 100;
  const incomePercent =
    incomeTarget > 0 ? Math.min(100, Math.round((monthlyIncome / incomeTarget) * 100)) : null;

  return (
    <div className="space-y-4">
      {dbError && (
        <Card className="border-destructive/50">
          <CardContent className="p-4 text-sm text-destructive">
            {dbError}. Add MONGODB_URI to .env, start MongoDB, then restart npm run dev.
          </CardContent>
        </Card>
      )}

      {categoryFilterWarning && (
        <Card className="border-primary/40">
          <CardContent className="p-4 text-sm text-muted-foreground">
            Expenses exist this month but are hidden by{' '}
            <Link href="/settings" className="font-medium text-primary underline">
              category spend settings
            </Link>
            . Turn categories on to include them in totals and charts.
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Spent today
            </p>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl tracking-tight">{formatCurrency(daily)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Income this month
            </p>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl tracking-tight text-success">
              {formatCurrency(monthlyIncome)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Spent this month
            </p>
          </CardHeader>
          <CardContent>
            <p className="font-display text-2xl tracking-tight">{formatCurrency(monthlySpend)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              Net this month
            </p>
          </CardHeader>
          <CardContent>
            <p
              className={`font-display text-2xl tracking-tight ${
                netMonth >= 0 ? 'text-success' : 'text-destructive'
              }`}
            >
              {netMonth >= 0 ? '+' : ''}
              {formatCurrency(netMonth)}
            </p>
            <p className="text-xs text-muted-foreground mt-1">Income − spending</p>
          </CardContent>
        </Card>
      </div>

      {incomeTarget > 0 && (
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="font-sans text-sm font-medium">Monthly income target</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm">
              {formatCurrency(monthlyIncome)} / {formatCurrency(incomeTarget)}
              {incomePercent !== null && (
                <span className="text-muted-foreground"> ({incomePercent}%)</span>
              )}
            </p>
            {incomePercent !== null && (
              <div className="h-2 rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full bg-primary transition-all"
                  style={{ width: `${incomePercent}%` }}
                />
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="flex items-center justify-between p-4 gap-2">
          <div>
            <p className="text-sm text-muted-foreground">Total expense entries</p>
            <p className="text-xl font-semibold">{count}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Button asChild size="sm">
              <Link href="/add">Add</Link>
            </Button>
            <Button asChild size="sm" variant="outline">
              <Link href="/budgets">Budgets</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
