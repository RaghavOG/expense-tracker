'use client';

import Link from 'next/link';
import { useCallback, useEffect, useState } from 'react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { CategoryFilterSelect } from '@/components/expenses/category-filter-select';
import { useToast } from '@/components/ui/toast';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency, formatAddedWhen, formatExpenseWhen } from '@/lib/format';
import type { ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function ExpenseList() {
  const { show } = useToast();
  const [expenses, setExpenses] = useState<ExpenseRecord[]>([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        <p className="text-xs text-muted-foreground">Newest added first</p>
      )}

      <ul className="space-y-3">
        {expenses.map((exp) => (
          <li key={exp.id}>
            <Card>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-semibold">{formatCurrency(exp.totalAmount)}</span>
                      <Badge variant="secondary">{getCategoryLabel(exp.category)}</Badge>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Paid by {exp.paidBy} · {formatExpenseWhen(exp.expenseDate)}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatAddedWhen(exp.addedAt)}</p>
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
                    onClick={() => void handleDelete(exp.id)}
                  >
                    Delete
                  </Button>
                </div>
              </CardContent>
            </Card>
          </li>
        ))}
      </ul>
    </div>
  );
}
