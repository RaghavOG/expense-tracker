'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { CategorySelect } from '@/components/expenses/category-select';
import { getCategoryLabel, type ExpenseCategory } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import type { BudgetRecord } from '@/types/budget';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function BudgetManager() {
  const [budgets, setBudgets] = useState<BudgetRecord[]>([]);
  const [category, setCategory] = useState<string>('all');
  const [pickCategory, setPickCategory] = useState<ExpenseCategory>('rent_home');
  const [limit, setLimit] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/budgets');
      const json = (await res.json()) as ApiResponse<BudgetRecord[]>;
      if (!json.success) throw new Error(json.error);
      setBudgets(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const limitAmount = parseFloat(limit);
    if (!Number.isFinite(limitAmount) || limitAmount <= 0) {
      setError('Enter a valid budget amount');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/budgets', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          category: category === 'all' ? 'all' : pickCategory,
          limitAmount,
        }),
      });
      const json = (await res.json()) as ApiResponse<BudgetRecord>;
      if (!json.success) throw new Error(json.error);
      setLimit('');
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    setError(null);
    try {
      const res = await fetch(`/api/budgets?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Delete failed');
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Set monthly spending limit (₹)</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid gap-2">
              <Label htmlFor="budget-scope">Budget scope</Label>
              <select
                id="budget-scope"
                className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
              >
                <option value="all">All spending</option>
                <option value="one">Single category</option>
              </select>
            </div>
            {category === 'one' && (
              <div className="grid gap-2">
                <Label htmlFor="budget-category">Category</Label>
                <CategorySelect
                  id="budget-category"
                  value={pickCategory}
                  onChange={setPickCategory}
                />
              </div>
            )}
            <div className="grid gap-2">
              <Label htmlFor="budget-limit">Limit (₹)</Label>
              <Input
                id="budget-limit"
                type="number"
                min="1"
                step="1"
                placeholder="5000"
                value={limit}
                onChange={(e) => setLimit(e.target.value)}
              />
            </div>
            {error && <p className="text-sm text-destructive">{error}</p>}
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Save budget'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your budgets</CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
          {!loading && budgets.length === 0 && (
            <p className="text-sm text-muted-foreground">No budgets set yet.</p>
          )}
          <ul className="space-y-2">
            {budgets.map((b) => (
              <li key={b.id} className="flex items-center justify-between gap-2 text-sm">
                <span>
                  {b.category === 'all' ? 'All spending' : getCategoryLabel(b.category)} —{' '}
                  {formatCurrency(b.limitAmount)}/mo
                </span>
                <Button type="button" variant="ghost" size="sm" onClick={() => handleDelete(b.id)}>
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
