'use client';

import { useCallback, useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { SettlementForm } from '@/components/balances/settlement-form';
import { onExpensesChanged } from '@/lib/expense-events';
import { formatCurrency } from '@/lib/format';
import type { SettlementRecord } from '@/types/settlement';

type BalanceData = {
  perspective: string;
  owesYou: Array<{ person: string; amount: number }>;
  youOwe: Array<{ person: string; amount: number }>;
  netBalances: Record<string, number>;
  recentSettlements: SettlementRecord[];
};

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function BalanceView() {
  const [data, setData] = useState<BalanceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/balances', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<BalanceData>;
      if (!json.success) {
        throw new Error(json.error);
      }
      setData(json.data);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load balances');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
    return onExpensesChanged(() => void load());
  }, [load]);

  if (loading && !data) {
    return <p className="text-sm text-muted-foreground">Loading balances…</p>;
  }

  if (error) {
    return <p className="text-sm text-destructive">{error}</p>;
  }

  if (!data) {
    return null;
  }

  const yourNet = data.netBalances[data.perspective] ?? 0;

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Your net position</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-display text-4xl font-extrabold tabular-nums tracking-tight">
            {yourNet >= 0 ? '+' : ''}
            {formatCurrency(yourNet)}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            Positive means others owe you overall (after settlements)
          </p>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Owes you</CardTitle>
        </CardHeader>
        <CardContent>
          {data.owesYou.length === 0 ? (
            <p className="text-sm text-muted-foreground">Nobody owes you</p>
          ) : (
            <ul className="space-y-2">
              {data.owesYou.map((row) => (
                <li key={row.person} className="flex justify-between text-sm">
                  <span>{row.person}</span>
                  <span className="font-medium text-success">
                    {formatCurrency(row.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">You owe</CardTitle>
        </CardHeader>
        <CardContent>
          {data.youOwe.length === 0 ? (
            <p className="text-sm text-muted-foreground">You owe nobody</p>
          ) : (
            <ul className="space-y-2">
              {data.youOwe.map((row) => (
                <li key={row.person} className="flex justify-between text-sm">
                  <span>{row.person}</span>
                  <span className="font-medium text-destructive">
                    {formatCurrency(row.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <SettlementForm initialData={data} onRecorded={() => void load()} />
    </div>
  );
}
