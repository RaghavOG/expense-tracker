import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { getCategoryLabel } from '@/lib/categories';
import { getSessionUser } from '@/lib/auth/server-session';
import { formatCurrency, formatDate } from '@/lib/format';
import { matchMerchantFromNote, QUICK_MERCHANTS } from '@/lib/quick-merchants';
import { connectDB } from '@/server/db';
import { listExpenses } from '@/server/services/expense.service';
import { getCategoryColor } from '@/lib/categories';

function groupLabel(date: Date): string {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diff = (today.getTime() - d.getTime()) / (86400000);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Yesterday';
  if (diff < 7) return 'This week';
  return formatDate(date);
}

export async function TransactionFeed() {
  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const expenses = await listExpenses(session.userId, { limit: 30, sortBy: 'added' });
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

    const groups = new Map<string, typeof expenses>();
    for (const exp of expenses) {
      const label = groupLabel(new Date(exp.expenseDate));
      const list = groups.get(label) ?? [];
      list.push(exp);
      groups.set(label, list);
    }

    return (
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold tracking-tight">Recent</h2>
          <Link
            href="/expenses"
            className="flex items-center text-xs font-semibold text-primary"
          >
            See all
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {Array.from(groups.entries()).map(([label, items]) => (
          <div key={label} className="space-y-2">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground px-1">
              {label}
            </p>
            <ul className="space-y-2">
              {items.map((exp) => {
                const merchant = matchMerchantFromNote(exp.note);
                const Icon = merchant?.icon;
                const title =
                  exp.note?.trim() || merchant?.name || getCategoryLabel(exp.category);
                const color = merchant
                  ? undefined
                  : getCategoryColor(exp.category);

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
                          {getCategoryLabel(exp.category)} · {formatDate(exp.expenseDate)}
                        </p>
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
