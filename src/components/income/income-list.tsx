'use client';

import { useCallback, useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useToast } from '@/components/ui/toast';
import { INCOME_SOURCE_LABELS } from '@/lib/income-sources';
import { formatCurrency, formatDate } from '@/lib/format';
import type { IncomeRecord } from '@/types/income';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function IncomeList() {
  const { show } = useToast();
  const [items, setItems] = useState<IncomeRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/income?month=current');
      const json = (await res.json()) as ApiResponse<{ income: IncomeRecord[] }>;
      if (!json.success) throw new Error(json.error);
      setItems(json.data.income);
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to load income', 'error');
    } finally {
      setLoading(false);
    }
  }, [show]);

  useEffect(() => {
    void load();
  }, [load]);

  async function handleDelete(id: string) {
    if (!confirm('Delete this income entry?')) return;
    try {
      const res = await fetch(`/api/income/${id}`, { method: 'DELETE' });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      await load();
      show('Deleted', 'default');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Delete failed', 'error');
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">This month&apos;s income</CardTitle>
      </CardHeader>
      <CardContent>
        {loading && <p className="text-sm text-muted-foreground">Loading…</p>}
        {!loading && items.length === 0 && (
          <p className="text-sm text-muted-foreground">No income recorded this month.</p>
        )}
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-start justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
            >
              <div>
                <p className="font-medium text-green-700 dark:text-green-400">
                  +{formatCurrency(item.amount)}
                </p>
                <p className="text-muted-foreground">
                  {INCOME_SOURCE_LABELS[item.source]} · {formatDate(item.receivedAt)}
                </p>
                {item.note && <p className="text-xs text-muted-foreground">{item.note}</p>}
              </div>
              <Button type="button" variant="ghost" size="sm" onClick={() => void handleDelete(item.id)}>
                Delete
              </Button>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
