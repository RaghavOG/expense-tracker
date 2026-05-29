'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CategorySelect } from '@/components/expenses/category-select';
import { DEFAULT_USER, type ExpenseCategory } from '@/lib/constants';
import { normalizeCategory } from '@/lib/categories';
import type { ExpenseRaw, ExpenseRecord, ExpenseResolved } from '@/types/expense';

type SplitRow = { person: string; amount: string };

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type ExpenseFormProps = {
  mode?: 'manual' | 'ai';
  expenseId?: string;
  initialRecord?: ExpenseRecord;
  defaultDisplayName?: string;
};

export function ExpenseForm({
  mode = 'manual',
  expenseId,
  initialRecord,
  defaultDisplayName,
}: ExpenseFormProps) {
  const router = useRouter();
  const { show } = useToast();
  const isEdit = Boolean(expenseId);
  const [totalAmount, setTotalAmount] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('offline_food');
  const [paidBy, setPaidBy] = useState(DEFAULT_USER);
  const [note, setNote] = useState('');
  const [splitType, setSplitType] = useState<'equal' | 'custom'>('equal');
  const [participants, setParticipants] = useState<SplitRow[]>([
    { person: DEFAULT_USER, amount: '' },
  ]);
  const [aiText, setAiText] = useState('');
  const [preview, setPreview] = useState<ExpenseResolved | null>(null);
  const [rawDraft, setRawDraft] = useState<ExpenseRaw | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expenseDate, setExpenseDate] = useState(() =>
    new Date().toISOString().slice(0, 10),
  );

  useEffect(() => {
    if (isEdit || defaultDisplayName) return;
    void fetch('/api/auth/me')
      .then((r) => r.json())
      .then((json: ApiResponse<{ user: { displayName: string } }>) => {
        if (json.success) {
          setPaidBy(json.data.user.displayName);
          setParticipants([{ person: json.data.user.displayName, amount: '' }]);
        }
      })
      .catch(() => undefined);
  }, [isEdit, defaultDisplayName]);

  useEffect(() => {
    if (defaultDisplayName && !initialRecord) {
      setPaidBy(defaultDisplayName);
      setParticipants([{ person: defaultDisplayName, amount: '' }]);
    }
  }, [defaultDisplayName, initialRecord]);

  useEffect(() => {
    if (!initialRecord) return;
    setTotalAmount(String(initialRecord.totalAmount));
    setCategory(normalizeCategory(initialRecord.category));
    setPaidBy(initialRecord.paidBy);
    setNote(initialRecord.note ?? '');
    setExpenseDate(new Date(initialRecord.createdAt).toISOString().slice(0, 10));
    setParticipants(
      initialRecord.splits.map((s) => ({
        person: s.person,
        amount: String(s.amount),
      })),
    );
    setSplitType('custom');
  }, [initialRecord]);

  function updateParticipant(index: number, field: keyof SplitRow, value: string) {
    setParticipants((rows) => rows.map((r, i) => (i === index ? { ...r, [field]: value } : r)));
  }

  function addParticipant() {
    setParticipants((rows) => [...rows, { person: '', amount: '' }]);
  }

  function removeParticipant(index: number) {
    setParticipants((rows) => rows.filter((_, i) => i !== index));
  }

  function buildRaw(): ExpenseRaw {
    const total = parseFloat(totalAmount);
    if (!Number.isFinite(total) || total <= 0) {
      throw new Error('Enter a valid amount');
    }

    const people = participants.map((p) => p.person.trim()).filter(Boolean);
    if (people.length === 0) {
      throw new Error('Add at least one participant');
    }

    const splits =
      splitType === 'equal'
        ? people.map((person) => ({ person, amount: null }))
        : people.map((person, i) => {
            const row = participants.find((p) => p.person.trim() === person);
            const amt = row?.amount ? parseFloat(row.amount) : NaN;
            return { person, amount: Number.isFinite(amt) ? amt : null };
          });

    return {
      totalAmount: total,
      category,
      paidBy: paidBy.trim() || DEFAULT_USER,
      splits,
      note: note.trim() || undefined,
      createdAt: new Date(`${expenseDate}T12:00:00`),
    };
  }

  async function handleParse() {
    setError(null);
    setPreview(null);
    setRawDraft(null);
    setLoading(true);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText, defaultPayer: paidBy }),
      });
      const json = (await res.json()) as ApiResponse<{ raw: ExpenseRaw; preview: ExpenseResolved }>;
      if (!json.success) {
        throw new Error(json.error);
      }
      setRawDraft(json.data.raw);
      setPreview(json.data.preview);
      setTotalAmount(String(json.data.preview.totalAmount));
      setCategory(normalizeCategory(json.data.preview.category));
      setPaidBy(json.data.preview.paidBy);
      setNote(json.data.preview.note ?? '');
      setParticipants(
        json.data.preview.splits.map((s) => ({
          person: s.person,
          amount: String(s.amount),
        })),
      );
      setSplitType('custom');
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Parse failed');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setError(null);
    setLoading(true);
    try {
      const raw = rawDraft ?? buildRaw();
      const url = isEdit ? `/api/expenses/${expenseId}` : '/api/expenses';
      const method = isEdit ? 'PATCH' : 'POST';
      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(raw),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!json.success) {
        throw new Error(json.error);
      }
      setPreview(null);
      setRawDraft(null);
      show(isEdit ? 'Expense updated' : 'Expense saved', 'success');
      router.push('/expenses');
      router.refresh();
    } catch (e) {
      const msg = e instanceof Error ? e.message : 'Save failed';
      setError(msg);
      show(msg, 'error');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-4">
      {mode === 'ai' && !isEdit && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Natural language</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Textarea
              placeholder='e.g. "Paid 300 for dinner, 80 Pulkit, rest mine"'
              value={aiText}
              onChange={(e) => setAiText(e.target.value)}
            />
            <Button type="button" variant="secondary" onClick={handleParse} disabled={loading || !aiText.trim()}>
              {loading ? 'Parsing…' : 'Preview'}
            </Button>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            {isEdit ? 'Edit expense' : preview ? 'Confirm expense' : 'Expense details'}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-2">
            <Label htmlFor="amount">Amount</Label>
            <Input
              id="amount"
              type="number"
              min="0"
              step="0.01"
              value={totalAmount}
              onChange={(e) => {
                setTotalAmount(e.target.value);
                setRawDraft(null);
                setPreview(null);
              }}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="category">Category</Label>
            <CategorySelect id="category" value={category} onChange={setCategory} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="paidBy">Paid by</Label>
            <Input id="paidBy" value={paidBy} onChange={(e) => setPaidBy(e.target.value)} />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="expenseDate">Date</Label>
            <Input
              id="expenseDate"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
            />
          </div>

          <div className="grid gap-2">
            <Label htmlFor="note">Note</Label>
            <Input id="note" value={note} onChange={(e) => setNote(e.target.value)} />
          </div>

          <div className="space-y-2">
            <Label>Split</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                variant={splitType === 'equal' ? 'default' : 'outline'}
                onClick={() => setSplitType('equal')}
              >
                Equal
              </Button>
              <Button
                type="button"
                size="sm"
                variant={splitType === 'custom' ? 'default' : 'outline'}
                onClick={() => setSplitType('custom')}
              >
                Custom
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            {participants.map((row, index) => (
              <div key={index} className="flex gap-2">
                <Input
                  placeholder="Name"
                  value={row.person}
                  onChange={(e) => updateParticipant(index, 'person', e.target.value)}
                />
                {splitType === 'custom' && (
                  <Input
                    type="number"
                    placeholder="Amt"
                    className="w-24"
                    value={row.amount}
                    onChange={(e) => updateParticipant(index, 'amount', e.target.value)}
                  />
                )}
                {participants.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeParticipant(index)}>
                    ×
                  </Button>
                )}
              </div>
            ))}
            <Button type="button" variant="outline" size="sm" onClick={addParticipant}>
              Add person
            </Button>
          </div>

          {preview && (
            <div className="rounded-md border bg-muted/40 p-3 text-sm">
              <p className="font-medium mb-1">Resolved splits</p>
              <ul className="space-y-1">
                {preview.splits.map((s) => (
                  <li key={s.person} className="flex justify-between">
                    <span>{s.person}</span>
                    <span>₹{s.amount.toFixed(2)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {error && <p className="text-sm text-destructive">{error}</p>}

          <Button type="button" className="w-full" onClick={handleSave} disabled={loading}>
            {loading ? 'Saving…' : isEdit ? 'Update expense' : preview ? 'Confirm & save' : 'Save expense'}
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
