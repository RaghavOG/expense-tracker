import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getCategoryColor, getCategoryLabel } from '@/lib/categories';
import { getCachedSession } from '@/lib/auth/cached-session';
import { calendarDayKey } from '@/lib/expense-dates';
import {
  formatAddedWhen,
  formatCurrency,
  formatExpenseWhen,
  formatGroupDateHeader,
} from '@/lib/format';
import { matchMerchantFromNote } from '@/lib/quick-merchants';
import { getHomeDashboard } from '@/server/services/dashboard.service';

export async function TransactionFeed() {
  try {
    const session = await getCachedSession();
    if (!session) return null;

    const { recentExpenses: expenses } = await getHomeDashboard(
      session.userId,
      session.displayName,
    );

    if (expenses.length === 0) {
      return (
        <section className="rounded-2xl border border-dashed border-border p-8 text-center">
          <p className="text-sm text-muted-foreground">No transactions yet</p>
          <Link href="/add" className="mt-2 inline-block text-sm font-bold text-primary">
            Add your first expense →
          </Link>
        </section>
      );
    }

    const groups = new Map<string, { label: string; items: typeof expenses }>();
    for (const exp of expenses) {
      const date = new Date(exp.expenseDate);
      const key = calendarDayKey(date);
      const header = formatGroupDateHeader(date);
      const existing = groups.get(key);
      if (existing) {
        existing.items.push(exp);
      } else {
        groups.set(key, { label: header, items: [exp] });
      }
    }

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Recent</h2>
          <Link href="/expenses" className="flex items-center text-xs font-semibold text-primary">
            See all
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {Array.from(groups.values()).map(({ label, items }) => (
          <div key={label} className="space-y-2">
            <p className="text-xs font-bold text-muted-foreground px-1">{label}</p>
            <ul className="space-y-2">
              {items.map((exp) => {
                const merchant = matchMerchantFromNote(exp.note);
                const Icon = merchant?.icon;
                const title =
                  exp.note?.trim() || merchant?.name || getCategoryLabel(exp.category);
                const color = merchant ? undefined : getCategoryColor(exp.category);

                return (
                  <li key={exp.id}>
                    <Link
                      href={`/expenses/${exp.id}/edit`}
                      className="flex items-center gap-3 rounded-xl bg-card p-3 shadow-card active:scale-[0.98] transition-transform"
                    >
                      <span
                        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                          merchant ? merchant.tileClass : ''
                        }`}
                        style={
                          !merchant ? { backgroundColor: `${color}22`, color } : undefined
                        }
                      >
                        {Icon ? (
                          <Icon className="h-5 w-5" strokeWidth={2.25} />
                        ) : (
                          <span className="text-sm font-bold">
                            {getCategoryLabel(exp.category).slice(0, 1)}
                          </span>
                        )}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold truncate">{title}</p>
                        <p className="text-xs text-muted-foreground">
                          {getCategoryLabel(exp.category)} · {formatExpenseWhen(exp.expenseDate)}
                        </p>
                        <p className="text-[11px] text-muted-foreground">{formatAddedWhen(exp.addedAt)}</p>
                      </div>
                      <span className="text-base font-bold text-expense shrink-0">
                        −{formatCurrency(exp.totalAmount)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </section>
    );
  } catch {
    return null;
  }
}
