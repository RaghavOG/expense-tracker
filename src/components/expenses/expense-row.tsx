import Link from 'next/link';
import { getCategoryColor, getCategoryLabel } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import { getPersonalSpendAmount, personMatchesSelf } from '@/lib/person-match';
import { matchMerchantFromNote } from '@/lib/quick-merchants';
import type { ExpenseRecord } from '@/types/expense';

type ExpenseRowProps = {
  expense: ExpenseRecord;
  selfName: string;
  /** Buttons shown after the amount. */
  actions?: React.ReactNode;
};

/** One expense. Tapping it opens the editor. */
export function ExpenseRow({ expense, selfName, actions }: ExpenseRowProps) {
  const merchant = matchMerchantFromNote(expense.note);
  const Icon = merchant?.icon;
  const label = getCategoryLabel(expense.category);
  const color = getCategoryColor(expense.category);
  const share = getPersonalSpendAmount(expense, selfName);
  const shared = share !== expense.totalAmount;
  const paidByOther = !personMatchesSelf(expense.paidBy, selfName);

  const meta = [
    expense.note?.trim() ? label : null,
    paidByOther ? `${expense.paidBy} paid` : null,
    shared ? `your share ${formatCurrency(share)}` : null,
  ].filter(Boolean);

  return (
    <div className="flex items-center">
      <Link
        href={`/expenses/${expense.id}/edit`}
        className="flex min-w-0 flex-1 items-center gap-3 px-4 py-3 transition-colors hover:bg-muted/60"
      >
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-sm font-bold ${merchant?.tileClass ?? ''}`}
          style={merchant ? undefined : { backgroundColor: `${color}26`, color }}
          aria-hidden
        >
          {Icon ? <Icon className="h-5 w-5" strokeWidth={2.25} /> : label.slice(0, 1)}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{expense.note?.trim() || label}</span>
          {meta.length > 0 && (
            <span className="block truncate text-sm text-muted-foreground">{meta.join(' · ')}</span>
          )}
        </span>
        <span className="shrink-0 font-bold tabular-nums">{formatCurrency(expense.totalAmount)}</span>
      </Link>
      {actions}
    </div>
  );
}

/** A day heading with its rows in a single card. */
export function ExpenseGroup({ title, total, children }: {
  title: React.ReactNode;
  total?: number;
  children: React.ReactNode;
}) {
  return (
    <section>
      <div className="mb-2 flex items-baseline justify-between gap-3 px-1 text-sm">
        <h3 className="min-w-0 truncate font-semibold text-muted-foreground">{title}</h3>
        {total !== undefined && (
          <span className="shrink-0 tabular-nums text-muted-foreground">{formatCurrency(total)}</span>
        )}
      </div>
      <ul className="divide-y divide-border overflow-hidden rounded-2xl border border-border/70 bg-card shadow-card">
        {children}
      </ul>
    </section>
  );
}
