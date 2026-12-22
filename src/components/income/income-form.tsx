'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { calendarDayKey, dateFromDayKey } from '@/lib/expense-dates';
import { useToast } from '@/components/ui/toast';
import {
  INCOME_SOURCES,
  INCOME_SOURCE_LABELS,
  type IncomeSource,
} from '@/lib/income-sources';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

export function IncomeForm() {
  const router = useRouter();
  const { show } = useToast();
  const [amount, setAmount] = useState('');
  const [source, setSource] = useState<IncomeSource>('salary');
  const [note, setNote] = useState('');
  const [receivedAt, setReceivedAt] = useState(() => calendarDayKey(new Date()));
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseFloat(amount);
    if (!Number.isFinite(value) || value <= 0) {
      show('Enter a valid amount in ₹', 'error');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/income', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: value,
          source,
          note: note.trim() || undefined,
          receivedAt: dateFromDayKey(receivedAt).toISOString(),
        }),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!json.success) throw new Error(json.error);
      show('Income recorded', 'success');
      setAmount('');
      setNote('');
      router.refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Record income</CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="incomeAmount">Amount (₹)</Label>
            <Input
              id="incomeAmount"
              type="number"
              min="0"
              step="0.01"
              placeholder="50000"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="incomeSource">Source</Label>
            <select
              id="incomeSource"
              className="flex h-11 w-full rounded-xl border border-input bg-background px-3 text-sm"
              value={source}
              onChange={(e) => setSource(e.target.value as IncomeSource)}
            >
              {INCOME_SOURCES.map((s) => (
                <option key={s} value={s}>
                  {INCOME_SOURCE_LABELS[s]}
                </option>
              ))}
            </select>
          </div>
          <div className="grid gap-2">
            <Label htmlFor="incomeDate">Received on</Label>
            <Input
              id="incomeDate"
              type="date"
              value={receivedAt}
              onChange={(e) => setReceivedAt(e.target.value)}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="incomeNote">Note (optional)</Label>
            <Input
              id="incomeNote"
              placeholder="e.g. March salary"
              value={note}
              onChange={(e) => setNote(e.target.value)}
            />
          </div>
          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Saving…' : 'Save income'}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
