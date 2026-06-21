'use client';

import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { CategoryFilterSelect } from '@/components/expenses/category-filter-select';
import { useToast } from '@/components/ui/toast';
import {
  getCategoryColor,
  getCategoryLabel,
  normalizeCategory,
} from '@/lib/categories';
import { formatCurrency, formatAddedWhen, formatExpenseWhen } from '@/lib/format';
import type { ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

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
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [category, setCategory] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const categoryGroups = useMemo(() => groupExpensesByCategory(expenses), [expenses]);
  const grandTotal = useMemo(
    () => Math.round(expenses.reduce((s, e) => s + e.totalAmount, 0) * 100) / 100,
    [expenses],
  );

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 300);
    return () => clearTimeout(t);
  }, [search]);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams();
      if (category) params.set('category', category);
      if (debouncedSearch) params.set('q', debouncedSearch);
      params.set('sort', 'added');
      const qs = params.toString();
      const res = await fetch(`/api/expenses${qs ? `?${qs}` : ''}`);
      const json = (await res.json()) as ApiResponse<ExpenseRecord[]>;
      if (!json.success) {
        throw new Error(json.error);
      }
      setExpenses(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, [category, debouncedSearch]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!window.confirm('Delete this expense?')) return;
    try {
      const res = await fetch(`/api/expenses/${id}`, { method: 'DELETE' });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      show('Expense deleted', 'success');
      await load();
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

  return (
    <div className="space-y-4">
      <Input
        placeholder="Search note, payer, person…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
      <CategoryFilterSelect value={category} onChange={setCategory} />

      <SegmentTabs
        options={[
          { value: 'list', label: 'All' },
          { value: 'category', label: 'By category' },
        ]}
        value={viewMode}
        onChange={setViewMode}
      />

      <div className="flex gap-2">
        <Button type="button" variant="outline" size="sm" className="flex-1" onClick={handleExport}>
          Export CSV
        </Button>
        <Button type="button" variant="outline" size="sm" className="flex-1" asChild>
          <Link href="/add?bulk=1">Bulk add</Link>
        </Button>
        <Button type="button" variant="outline" size="sm" className="flex-1" onClick={() => void load()}>
          Refresh
        </Button>
      </div>

      {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
      {error && <p className="text-sm text-destructive">{error}</p>}

      {!loading && expenses.length === 0 && (
        <p className="text-sm text-muted-foreground">No expenses found.</p>
      )}

      {!loading && expenses.length > 0 && (
        <div className="flex items-center justify-between text-xs text-muted-foreground">
          <span>
            {expenses.length} expense{expenses.length === 1 ? '' : 's'}
            {viewMode === 'list' ? ' · newest added first' : ` · ${categoryGroups.length} categories`}
          </span>
          <span className="font-semibold text-foreground">{formatCurrency(grandTotal)}</span>
        </div>
      )}

      {viewMode === 'category' && !loading && categoryGroups.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
          {categoryGroups.map((group) => (
            <button
              key={group.category}
              type="button"
              onClick={() => {
                document.getElementById(`category-${group.category}`)?.scrollIntoView({
                  behavior: 'smooth',
                  block: 'start',
                });
              }}
              className="shrink-0 rounded-full border border-border bg-card px-3 py-1.5 text-left text-xs hover:bg-muted/80 transition-colors"
            >
              <span
                className="inline-block h-2 w-2 rounded-full mr-1.5 align-middle"
                style={{ backgroundColor: group.color }}
              />
              <span className="font-medium">{group.label}</span>
              <span className="text-muted-foreground ml-1">{formatCurrency(group.total)}</span>
            </button>
          ))}
        </div>
      )}

      {viewMode === 'list' && (
        <ul className="space-y-3">
          {expenses.map((exp) => (
            <li key={exp.id}>
              <ExpenseCard exp={exp} onDelete={() => void handleDelete(exp.id)} />
            </li>
          ))}
        </ul>
      )}

      {viewMode === 'category' && (
        <div className="space-y-6">
          {categoryGroups.map((group) => (
            <section key={group.category} id={`category-${group.category}`} className="space-y-3">
              <div className="flex items-center justify-between gap-2 sticky top-0 z-10 bg-background/95 backdrop-blur-sm py-2 -mx-1 px-1">
                <div className="flex items-center gap-2 min-w-0">
                  <span
                    className="h-3 w-3 shrink-0 rounded-full"
                    style={{ backgroundColor: group.color }}
                  />
                  <h2 className="font-bold text-sm truncate">{group.label}</h2>
                  <Badge variant="secondary" className="text-[10px] shrink-0">
                    {group.count}
                  </Badge>
                </div>
                <span className="text-sm font-bold text-expense shrink-0">
                  {formatCurrency(group.total)}
                </span>
              </div>
              <ul className="space-y-3">
                {group.items.map((exp) => (
                  <li key={exp.id}>
                    <ExpenseCard exp={exp} onDelete={() => void handleDelete(exp.id)} compact />
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function ExpenseCard({
  exp,
  onDelete,
  compact,
}: {
  exp: ExpenseRecord;
  onDelete: () => void;
  compact?: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-4 space-y-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold">{formatCurrency(exp.totalAmount)}</span>
              {!compact && (
                <Badge variant="secondary">{getCategoryLabel(exp.category)}</Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Paid by {exp.paidBy} · {formatExpenseWhen(exp.expenseDate)}
            </p>
            {!compact && (
              <p className="text-xs text-muted-foreground">{formatAddedWhen(exp.addedAt)}</p>
            )}
            {exp.note && <p className="text-sm mt-1">{exp.note}</p>}
            <p className="text-xs text-muted-foreground mt-2">
              {exp.splits.map((s) => `${s.person}: ${formatCurrency(s.amount)}`).join(' · ')}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm" className="flex-1">
            <Link href={`/expenses/${exp.id}/edit`}>Edit</Link>
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="flex-1"
            onClick={onDelete}
          >
            Delete
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
