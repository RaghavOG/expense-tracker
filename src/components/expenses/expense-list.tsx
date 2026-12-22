'use client';

import { Mail, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { CategoryFilterSelect } from '@/components/expenses/category-filter-select';
import { ExpenseGroup, ExpenseRow } from '@/components/expenses/expense-row';
import { ExpenseNotifyDialog } from '@/components/expenses/expense-notify-dialog';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { useToast } from '@/components/ui/toast';
import {
  getCategoryColor,
  getCategoryLabel,
  normalizeCategory,
} from '@/lib/categories';
import { emitExpensesChanged, onExpensesChanged } from '@/lib/expense-events';
import { formatCurrency } from '@/lib/format';
import { groupByDay } from '@/lib/group-by-day';
import type { ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

const PAGE_SIZE = 200;

type ViewMode = 'list' | 'category';

type CategoryGroup = {
  category: string;
  label: string;
  color: string;
  total: number;
  count: number;
  items: ExpenseRecord[];
};

function groupExpensesByCategory(expenses: ExpenseRecord[]): CategoryGroup[] {
  const map = new Map<string, ExpenseRecord[]>();

  for (const exp of expenses) {
    const cat = normalizeCategory(exp.category);
    const list = map.get(cat) ?? [];
    list.push(exp);
    map.set(cat, list);
  }

  return [...map.entries()]
    .map(([category, items]) => {
      const sorted = [...items].sort(
        (a, b) => new Date(b.addedAt).getTime() - new Date(a.addedAt).getTime(),
      );
      const total = Math.round(sorted.reduce((s, e) => s + e.totalAmount, 0) * 100) / 100;
      return {
        category,
        label: getCategoryLabel(category),
        color: getCategoryColor(category),
        total,
        count: sorted.length,
        items: sorted,
      };
    })
    .sort((a, b) => b.total - a.total);
}

export function ExpenseList() {
  const { show } = useToast();
  const selfName = useQuickAdd().data.selfName;
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [category, setCategory] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notifyExpense, setNotifyExpense] = useState<ExpenseRecord | null>(null);

  const [limit, setLimit] = useState(PAGE_SIZE);

  const hasMore = expenses.length >= limit;
  const days = useMemo(() => groupByDay(expenses), [expenses]);
  const categoryGroups = useMemo(() => groupExpensesByCategory(expenses), [expenses]);
  const grandTotal = useMemo(
    () => Math.round(expenses.reduce((s, e) => s + e.totalAmount, 0) * 100) / 100,
    [expenses],
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const latest = useRef(0);
  const load = useCallback(async () => {
    // Typing fires overlapping requests; only the newest may update the list.
    const request = ++latest.current;
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (debouncedSearch) params.set('q', debouncedSearch);
      params.set('sort', 'expenseDate');
      params.set('limit', String(limit));
      const res = await fetch(`/api/expenses?${params.toString()}`);

      const json = (await res.json()) as ApiResponse<ExpenseRecord[]>;
      if (!json.success) {
        throw new Error(json.error);
      }
      if (request === latest.current) setExpenses(json.data);
    } catch (e) {
      if (request === latest.current) setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      if (request === latest.current) setLoading(false);
    }
  }, [category, debouncedSearch, limit]);

  useEffect(() => {
    void load();
    return onExpensesChanged(() => void load());
  }, [load]);

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this expense?')) return;
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      show('Expense deleted', 'success');
      emitExpensesChanged();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Delete failed', 'error');
    }
  }

  function handleExport() {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (debouncedSearch) params.set('q', debouncedSearch);
    const qs = params.toString();
    window.location.href = `/api/expenses/export${qs ? `?${qs}` : ''}`;
  }

  const rows = (items: ExpenseRecord[]) =>
    items.map((exp) => (
      <li key={exp.id}>
        <ExpenseRow
          expense={exp}
          selfName={selfName}
          actions={
            <div className="flex shrink-0 pr-2">
              {exp.splits.length > 1 && (
                <RowAction label="Email people on this split" onClick={() => setNotifyExpense(exp)}>
                  <Mail className="h-4 w-4" />
                </RowAction>
              )}
              <RowAction label="Delete" onClick={() => void handleDelete(exp.id)}>
                <Trash2 className="h-4 w-4" />
              </RowAction>
            </div>
          }
        />
      </li>
    ));

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Input
          type="search"
          aria-label="Search expenses"
          placeholder="Search note, payer, person…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <CategoryFilterSelect value={category} onChange={setCategory} />
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <SegmentTabs
          options={[
            { value: 'list', label: 'By day' },
            { value: 'category', label: 'By category' },
          ]}
          value={viewMode}
          onChange={setViewMode}
          className="min-w-56 flex-1 sm:flex-none"
        />
        <div className="ml-auto flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href="/add?bulk=1">Import</Link>
          </Button>
          <Button type="button" variant="outline" size="sm" onClick={handleExport}>
            Export CSV
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="flex items-center justify-between gap-3 text-sm text-destructive">
          {error}
          <Button type="button" variant="outline" size="sm" onClick={() => void load()}>
            Try again
          </Button>
        </div>
      )}

      {loading && expenses.length === 0 && (
        <div className="h-64 animate-pulse rounded-2xl bg-muted" aria-label="Loading expenses" />
      )}

      {!loading && !error && expenses.length === 0 && (
        <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
          {category || debouncedSearch
            ? 'Nothing matches. Try another word or category.'
            : 'No expenses yet. Tap + to add your first one.'}
        </p>
      )}

      {expenses.length > 0 && (
        <p className="text-sm text-muted-foreground">
          {hasMore ? `Latest ${expenses.length}` : expenses.length} expense
          {expenses.length === 1 ? '' : 's'},{' '}
          <span className="font-semibold tabular-nums text-foreground">
            {formatCurrency(grandTotal)}
          </span>
        </p>
      )}

      {viewMode === 'list'
        ? days.map((day) => (
            <ExpenseGroup key={day.key} title={day.label} total={day.total}>
              {rows(day.items)}
            </ExpenseGroup>
          ))
        : categoryGroups.map((group) => (
            <ExpenseGroup
              key={group.category}
              total={group.total}
              title={
                <span className="inline-flex items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: group.color }}
                  />
                  {group.label} · {group.count}
                </span>
              }
            >
              {rows(group.items)}
            </ExpenseGroup>
          ))}

      {hasMore && (
        <Button
          type="button"
          variant="outline"
          className="w-full"
          disabled={loading}
          onClick={() => setLimit((n) => n + PAGE_SIZE)}
        >
          {loading ? 'Loading…' : 'Show older'}
        </Button>
      )}

      {notifyExpense && (
        <ExpenseNotifyDialog
          expense={notifyExpense}
          selfName={selfName}
          open
          onClose={() => setNotifyExpense(null)}
        />
      )}
    </div>
  );
}

function RowAction({
  label,
  onClick,
  children,
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
    >
      {children}
    </button>
  );
}
