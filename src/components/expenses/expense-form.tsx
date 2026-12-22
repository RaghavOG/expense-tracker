'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { CategorySelect } from '@/components/expenses/category-select';
import { buildPersonOptions, PersonSelect } from '@/components/expenses/person-select';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { useToast } from '@/components/ui/toast';
import { normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import { calendarDayKey, dateFromDayKey } from '@/lib/expense-dates';
import { emitExpensesChanged } from '@/lib/expense-events';
import { formatCurrency } from '@/lib/format';
import type { ExpenseRaw, ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };
type SplitRow = { person: string; amount: string };
type SplitType = 'equal' | 'custom';

type ExpenseFormProps = {
  selfName: string;
  /** Present when editing. */
  record?: ExpenseRecord;
};

/** Equal shares may differ by a paisa because of rounding. */
function isEqualSplit(record: ExpenseRecord): boolean {
  const paise = record.splits.map((s) => Math.round(s.amount * 100));
  return Math.max(...paise) - Math.min(...paise) <= 1;
}

/** Every field on one screen; used for the detailed add and for editing. */
export function ExpenseForm({ selfName, record }: ExpenseFormProps) {
  const router = useRouter();
  const { show } = useToast();
  const { data } = useQuickAdd();

  const [amount, setAmount] = useState(record ? String(record.totalAmount) : '');
  const [note, setNote] = useState(record?.note ?? '');
  const [category, setCategory] = useState<ExpenseCategory>(
    normalizeCategory(record?.category ?? 'misc'),
  );
  const [dateKey, setDateKey] = useState(() =>
    calendarDayKey(record ? new Date(record.expenseDate) : new Date()),
  );
  const [paidBy, setPaidBy] = useState(record?.paidBy ?? selfName);
  const [splitType, setSplitType] = useState<SplitType>(
    record && !isEqualSplit(record) ? 'custom' : 'equal',
  );
  const [rows, setRows] = useState<SplitRow[]>(
    record?.splits.map((s) => ({ person: s.person, amount: String(s.amount) })) ?? [
      { person: selfName, amount: '' },
    ],
  );
  const [newPerson, setNewPerson] = useState('');
  const [saving, setSaving] = useState(false);

  const people = useMemo(
    () =>
      buildPersonOptions(
        selfName,
        data.contacts.map((name) => ({ name })),
        [paidBy, ...rows.map((r) => r.person)],
      ),
    [selfName, data.contacts, paidBy, rows],
  );
  const inSplit = (name: string) =>
    rows.some((r) => r.person.toLowerCase() === name.toLowerCase());

  const total = Number(amount) || 0;
  const assigned = rows.reduce((sum, r) => sum + (Number(r.amount) || 0), 0);
  const unassigned = Math.round((total - assigned) * 100) / 100;
  const isCustom = splitType === 'custom' && rows.length > 1;

  function addPerson(name: string) {
    const trimmed = name.trim();
    if (!trimmed || inSplit(trimmed)) return;
    setRows((prev) => [...prev, { person: trimmed, amount: '' }]);
    setNewPerson('');
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (total <= 0) {
      show('Enter an amount', 'error');
      return;
    }
    if (isCustom && unassigned !== 0) {
      show(
        unassigned > 0
          ? `${formatCurrency(unassigned)} isn’t assigned to anyone yet`
          : `Shares are ${formatCurrency(-unassigned)} more than the total`,
        'error',
      );
      return;
    }

    const body: ExpenseRaw = {
      totalAmount: total,
      category,
      paidBy,
      splits: rows.map((r) => ({
        person: r.person,
        amount: isCustom ? Number(r.amount) || 0 : null,
      })),
      note: note.trim() || undefined,
      expenseDate: dateFromDayKey(dateKey),
    };

    setSaving(true);
    try {
      const res = await fetch(record ? `/api/expenses/${record.id}` : '/api/expenses', {
        method: record ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const json = (await res.json()) as ApiResponse<ExpenseRecord>;
      if (!json.success) throw new Error(json.error);
      show(record ? 'Expense updated' : `${formatCurrency(total)} saved`, 'success');
      emitExpensesChanged();
      router.push(record ? '/expenses' : '/');
      router.refresh();
    } catch (err) {
      show(err instanceof Error ? err.message : 'Save failed', 'error');
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="space-y-2">
        <Label htmlFor="amount">Amount</Label>
        <div className="flex items-center gap-2 border-b-2 border-border pb-1 focus-within:border-primary">
          <span className="text-4xl font-bold text-muted-foreground">₹</span>
          <input
            id="amount"
            type="number"
            inputMode="decimal"
            min="0"
            step="0.01"
            placeholder="0"
            autoFocus={!record}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="w-full min-w-0 bg-transparent text-5xl font-extrabold tabular-nums tracking-tight outline-none placeholder:text-muted-foreground/40"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="note">What for?</Label>
        <Input
          id="note"
          placeholder="Dinner at Bistro"
          maxLength={500}
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="category">Category</Label>
          <CategorySelect id="category" value={category} onChange={setCategory} />
        </div>
        <div className="space-y-2">
          <Label htmlFor="expenseDate">Date</Label>
          <Input
            id="expenseDate"
            type="date"
            required
            value={dateKey}
            onChange={(e) => setDateKey(e.target.value)}
          />
        </div>
      </div>

      <fieldset className="space-y-4 rounded-2xl border border-border/70 bg-card p-4">
        <legend className="sr-only">Who shared it</legend>
        <div className="flex items-center justify-between gap-3">
          <p className="font-semibold">Shared by</p>
          {rows.length > 1 && (
            <SegmentTabs
              options={[
                { value: 'equal', label: 'Equal' },
                { value: 'custom', label: 'Custom' },
              ]}
              value={splitType}
              onChange={setSplitType}
              className="w-48"
            />
          )}
        </div>

        <ul className="space-y-2">
          {rows.map((row, i) => (
            <li key={row.person} className="flex min-h-11 items-center gap-2">
              <span className="min-w-0 flex-1 truncate font-medium">
                {row.person}
                {row.person === selfName && ' (you)'}
              </span>
              {isCustom ? (
                <Input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  aria-label={`${row.person}’s share`}
                  placeholder="0"
                  value={row.amount}
                  onChange={(e) =>
                    setRows((prev) =>
                      prev.map((r, j) => (j === i ? { ...r, amount: e.target.value } : r)),
                    )
                  }
                  className="w-28 text-right tabular-nums"
                />
              ) : (
                <span className="tabular-nums text-muted-foreground">
                  {formatCurrency(Math.round((total / rows.length) * 100) / 100)}
                </span>
              )}
              {rows.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${row.person}`}
                  onClick={() => setRows((prev) => prev.filter((_, j) => j !== i))}
                  className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </li>
          ))}
        </ul>

        {isCustom && unassigned !== 0 && (
          <p className="text-sm font-medium text-expense">
            {unassigned > 0
              ? `${formatCurrency(unassigned)} left to assign`
              : `${formatCurrency(-unassigned)} over the total`}
          </p>
        )}

        <div className="flex flex-wrap gap-2">
          {people
            .filter((p) => !inSplit(p.name))
            .map((p) => (
              <button
                key={p.name}
                type="button"
                onClick={() => addPerson(p.name)}
                className="h-10 rounded-full border border-border px-4 text-sm font-semibold hover:border-primary/50"
              >
                + {p.name}
              </button>
            ))}
        </div>
        <div className="flex gap-2">
          <Input
            aria-label="Add someone new"
            placeholder="Add someone new"
            maxLength={64}
            value={newPerson}
            onChange={(e) => setNewPerson(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              addPerson(newPerson);
            }}
          />
          <Button
            type="button"
            variant="outline"
            className="h-11"
            disabled={!newPerson.trim()}
            onClick={() => addPerson(newPerson)}
          >
            Add
          </Button>
        </div>

        {people.length > 1 && (
          <div className="space-y-2 border-t border-border pt-4">
            <Label htmlFor="paidBy">Paid by</Label>
            <PersonSelect id="paidBy" value={paidBy} onChange={setPaidBy} people={people} />
          </div>
        )}
      </fieldset>

      <Button type="submit" size="lg" className="w-full" disabled={saving}>
        {saving ? 'Saving…' : record ? 'Save changes' : 'Save expense'}
      </Button>
    </form>
  );
}
