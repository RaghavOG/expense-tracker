import { Plus } from 'lucide-react';
import Link from 'next/link';
import { getCachedSession } from '@/lib/auth/cached-session';
import { formatCurrency, formatDayAndDateShort, formatMonth } from '@/lib/format';
import { getHomeDashboard, type HomeDashboardData } from '@/server/services/dashboard.service';

export async function BalanceHero() {
  const session = await getCachedSession();
  if (!session) return null;

  let data: HomeDashboardData;
  try {
    data = await getHomeDashboard(session.userId, session.displayName);
  } catch (e) {
    console.error('[home] dashboard', e);
    return (
      <section role="alert" className="rounded-2xl border border-destructive/40 bg-card p-5">
        <h1 className="font-bold">Can’t reach your expenses right now</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Your data is safe. Reload the page in a moment.
        </p>
      </section>
    );
  }

  const now = new Date();
  return (
    <section>
      <div className="flex items-baseline justify-between gap-3 text-sm text-muted-foreground">
        <h1>
          Hey <span className="font-semibold text-foreground">{data.displayName.split(' ')[0]}</span>
        </h1>
        <p>{formatDayAndDateShort(now)}</p>
      </div>

      <p className="mt-5 text-sm font-medium text-muted-foreground">Spent in {formatMonth(now)}</p>
      <p className="mt-1 text-5xl font-extrabold tabular-nums tracking-tighter sm:text-6xl">
        {formatCurrency(data.monthlySpend)}
      </p>

      <dl className="mt-5 grid grid-cols-3 divide-x divide-border border-y border-border py-3 text-sm">
        <div>
          <dt className="text-muted-foreground">Today</dt>
          <dd className="mt-0.5 font-bold tabular-nums">{formatCurrency(data.dailySpend)}</dd>
        </div>
        <div className="pl-4">
          <dt>
            <Link
              href="/add?mode=income"
              className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground"
            >
              Income
              <Plus className="h-3.5 w-3.5 text-primary" aria-label="Add income" />
            </Link>
          </dt>
          <dd className="mt-0.5 font-bold tabular-nums text-income">
            {formatCurrency(data.monthlyIncome)}
          </dd>
        </div>
        <div className="pl-4">
          <dt className="text-muted-foreground">Left over</dt>
          <dd
            className={`mt-0.5 font-bold tabular-nums ${data.monthlyIncome > 0 && data.netMonth < 0 ? 'text-expense' : ''}`}
          >
            {data.monthlyIncome > 0 ? formatCurrency(data.netMonth) : '—'}
          </dd>
        </div>
      </dl>
    </section>
  );
}
