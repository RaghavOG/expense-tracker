'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useToast } from '@/components/ui/toast';
import { formatCurrency } from '@/lib/format';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type IncomeBudgetData = {
  monthlyIncomeTarget: number;
  earnedThisMonth: number;
  remaining: number;
};

export function MonthlyIncomeSettings() {
  const { show } = useToast();
  const [target, setTarget] = useState('');
  const [stats, setStats] = useState<IncomeBudgetData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings/monthly-income', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<IncomeBudgetData>;
      if (!json.success) throw new Error(json.error);
      setStats(json.data);
      setTarget(String(json.data.monthlyIncomeTarget || ''));
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to load', 'error');
    } finally {
      setLoading(false);
    }
  }, [show]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const value = parseFloat(target);
    if (!Number.isFinite(value) || value < 0) {
      show('Enter a valid monthly target in ₹', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settings/monthly-income', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ monthlyIncomeTarget: value }),
      });
      const json = (await res.json()) as ApiResponse<{ monthlyIncomeTarget: number }>;
      if (!json.success) throw new Error(json.error);
      show('Monthly income target saved', 'success');
      await load();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return <p className="text-sm text-muted-foreground">Loading…</p>;
  }

  const percent =
    stats && stats.monthlyIncomeTarget > 0
      ? Math.min(100, Math.round((stats.earnedThisMonth / stats.monthlyIncomeTarget) * 100))
      : null;

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Set how much you expect to earn each month (₹). Compare with recorded income on the dashboard.
      </p>

      {stats && stats.monthlyIncomeTarget > 0 && (
        <div className="rounded-lg border border-border bg-muted/30 p-3 text-sm space-y-1">
          <p>
            Earned this month: <strong>{formatCurrency(stats.earnedThisMonth)}</strong> of{' '}
            {formatCurrency(stats.monthlyIncomeTarget)}
          </p>
          {percent !== null && (
            <div className="h-2 rounded-full bg-muted overflow-hidden">
              <div
                  className="h-full bg-primary transition-all"
                style={{ width: `${percent}%` }}
              />
            </div>
          )}
          {stats.remaining > 0 && (
            <p className="text-xs text-muted-foreground">
              {formatCurrency(stats.remaining)} left to reach target
            </p>
          )}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-3">
        <div className="grid gap-2">
          <Label htmlFor="monthlyIncomeTarget">Monthly income target (₹)</Label>
          <Input
            id="monthlyIncomeTarget"
            type="number"
            min="0"
            step="1"
            placeholder="e.g. 80000"
            value={target}
            onChange={(e) => setTarget(e.target.value)}
          />
        </div>
        <Button type="submit" className="w-full" disabled={saving}>
          {saving ? 'Saving…' : 'Save monthly target'}
        </Button>
      </form>
    </div>
  );
}
