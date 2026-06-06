import Link from 'next/link';
import { ArrowDownLeft, ArrowUpRight, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { getCachedSession } from '@/lib/auth/cached-session';
import { formatCurrency, formatDayAndDate } from '@/lib/format';
import { getHomeDashboard } from '@/server/services/dashboard.service';

export async function BalanceHero() {
  try {
    const session = await getCachedSession();
    if (!session) return null;

    const data = await getHomeDashboard(session.userId, session.displayName);
    const monthLabel = new Date().toLocaleDateString('en-IN', {
      month: 'long',
      year: 'numeric',
    });
    const todayLabel = formatDayAndDate(new Date());

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{monthLabel}</p>
            <h1 className="text-xl font-bold tracking-tight">
              Hey, {data.displayName.split(' ')[0]}
            </h1>
            <p className="text-xs text-muted-foreground mt-0.5">{todayLabel}</p>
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
              data.netMonth >= 0 ? 'text-foreground' : 'text-expense'
            }`}
          >
            {data.netMonth >= 0 ? '+' : ''}
            {formatCurrency(data.netMonth)}
          </p>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-income/10 p-3">
              <div className="flex items-center gap-1.5 text-income">
                <ArrowDownLeft className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase">Income</span>
              </div>
              <p className="mt-1 text-lg font-bold text-income">
                {formatCurrency(data.monthlyIncome)}
              </p>
            </div>
            <div className="rounded-xl bg-expense/10 p-3">
              <div className="flex items-center gap-1.5 text-expense">
                <ArrowUpRight className="h-4 w-4" />
                <span className="text-xs font-semibold uppercase">Spent</span>
              </div>
              <p className="mt-1 text-lg font-bold text-expense">
                {formatCurrency(data.monthlySpend)}
              </p>
            </div>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            Today:{' '}
            <span className="font-semibold text-foreground">{formatCurrency(data.dailySpend)}</span>{' '}
            spent
          </p>
        </div>
      </section>
    );
  } catch {
    return null;
  }
}
