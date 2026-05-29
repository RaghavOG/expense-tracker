'use client';

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { PersonSelect, buildPersonOptions } from '@/components/expenses/person-select';
import { useToast } from '@/components/ui/toast';
import { formatCurrency, formatDate } from '@/lib/format';
import type { ContactRecord } from '@/types/contact';
import type { SettlementRecord } from '@/types/settlement';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type BalanceData = {
  perspective: string;
  owesYou: Array<{ person: string; amount: number }>;
  youOwe: Array<{ person: string; amount: number }>;
  recentSettlements: SettlementRecord[];
};

type SettlementFormProps = {
  onRecorded: () => void;
  initialData?: BalanceData | null;
};

export function SettlementForm({ onRecorded, initialData }: SettlementFormProps) {
  const { show } = useToast();
  const [selfName, setSelfName] = useState(initialData?.perspective ?? '');
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [fromPerson, setFromPerson] = useState('');
  const [toPerson, setToPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [recent, setRecent] = useState<SettlementRecord[]>(initialData?.recentSettlements ?? []);

  useEffect(() => {
    void fetch('/api/contacts')
      .then((r) => r.json())
      .then((json: ApiResponse<{ contacts: ContactRecord[]; selfName: string }>) => {
        if (json.success) {
          setContacts(json.data.contacts);
          setSelfName(json.data.selfName);
        }
      });
  }, []);

  useEffect(() => {
    if (initialData?.recentSettlements) {
      setRecent(initialData.recentSettlements);
    }
  }, [initialData]);

  const people = buildPersonOptions(selfName, contacts, [fromPerson, toPerson]);

  function quickFill(payer: string, receiver: string, amt: number) {
    setFromPerson(payer);
    setToPerson(receiver);
    setAmount(String(amt));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = parseFloat(amount);
    if (!Number.isFinite(value) || value <= 0) {
      show('Enter a valid amount in ₹', 'error');
      return;
    }
    if (!fromPerson.trim() || !toPerson.trim()) {
      show('Select who paid and who received', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/settlements', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fromPerson: fromPerson.trim(),
          toPerson: toPerson.trim(),
          amount: value,
          note: note.trim() || undefined,
        }),
      });
      const json = (await res.json()) as ApiResponse<{ settlement: SettlementRecord }>;
      if (!json.success) throw new Error(json.error);
      show('Settlement recorded', 'success');
      setAmount('');
      setNote('');
      onRecorded();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Failed to record', 'error');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    try {
      const res = await fetch(`/api/settlements?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const json = (await res.json()) as ApiResponse<{ deleted: boolean }>;
      if (!json.success) throw new Error(json.error);
      show('Settlement removed', 'default');
      onRecorded();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Delete failed', 'error');
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Record settlement</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            When someone pays back what they owe (e.g. Pulkit pays you ₹500), record it here.
          </p>

          {initialData && initialData.youOwe.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Quick: you owe</p>
              {initialData.youOwe.map((row) => (
                <Button
                  key={row.person}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full justify-between"
                  onClick={() => quickFill(selfName, row.person, row.amount)}
                >
                  <span>You paid {row.person}</span>
                  <span>{formatCurrency(row.amount)}</span>
                </Button>
              ))}
            </div>
          )}

          {initialData && initialData.owesYou.length > 0 && (
            <div className="space-y-2">
              <p className="text-xs font-medium text-muted-foreground">Quick: owes you</p>
              {initialData.owesYou.map((row) => (
                <Button
                  key={row.person}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="w-full justify-between"
                  onClick={() => quickFill(row.person, selfName, row.amount)}
                >
                  <span>{row.person} paid you</span>
                  <span>{formatCurrency(row.amount)}</span>
                </Button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div className="grid gap-2">
              <Label>Paid by (from)</Label>
              <PersonSelect
                value={fromPerson}
                onChange={setFromPerson}
                people={people}
                placeholder="Who paid?"
              />
            </div>
            <div className="grid gap-2">
              <Label>Received by (to)</Label>
              <PersonSelect
                value={toPerson}
                onChange={setToPerson}
                people={people}
                placeholder="Who received?"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="settleAmount">Amount (₹)</Label>
              <Input
                id="settleAmount"
                type="number"
                min="0"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="settleNote">Note (optional)</Label>
              <Input id="settleNote" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <Button type="submit" className="w-full" disabled={saving}>
              {saving ? 'Saving…' : 'Record settlement'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {recent.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent settlements</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm">
              {recent.map((s) => (
                <li
                  key={s.id}
                  className="flex items-center justify-between gap-2 border-b border-border pb-2 last:border-0"
                >
                  <span>
                    {s.fromPerson} → {s.toPerson}: {formatCurrency(s.amount)}
                    <span className="block text-xs text-muted-foreground">
                      {formatDate(s.createdAt)}
                    </span>
                  </span>
                  <Button type="button" variant="ghost" size="sm" onClick={() => void handleDelete(s.id)}>
                    Undo
                  </Button>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
