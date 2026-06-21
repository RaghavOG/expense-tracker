'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { FileUp, Sparkles, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import type { ExpenseRaw, ExpenseResolved } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type DraftExpense = {
  raw: ExpenseRaw;
  preview: ExpenseResolved;
};

type BulkMode = 'ai' | 'csv';

const AI_PLACEHOLDER = `Paste a list — one expense per line. Include dates when you can:

15 Jun Swiggy 280 dinner
12 Jun Uber 95 to office
10 Jun Blinkit 450 groceries
Subway 320 online order 8 Jun`;

export function BulkExpenseForm() {
  const router = useRouter();
  const { show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<BulkMode>('ai');
  const [aiText, setAiText] = useState('');
  const [csvText, setCsvText] = useState('');
  const [drafts, setDrafts] = useState<DraftExpense[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleAiParse() {
    setLoading(true);
    try {
      const res = await fetch('/api/parse/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText }),
      });
      const json = (await res.json()) as ApiResponse<{
        raws: ExpenseRaw[];
        previews: ExpenseResolved[];
      }>;
      if (!json.success) throw new Error(json.error);
      setDrafts(
        json.data.raws.map((raw, i) => ({
          raw,
          preview: json.data.previews[i],
        })),
      );
      show(`Parsed ${json.data.raws.length} expenses`, 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Parse failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleCsvParse(text?: string) {
    const csv = text ?? csvText;
    if (!csv.trim()) {
      show('Paste or upload CSV first', 'error');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/expenses/bulk', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ csv }),
      });
      const json = (await res.json()) as ApiResponse<{
        raws: ExpenseRaw[];
        previews: ExpenseResolved[];
      }>;
      if (!json.success) throw new Error(json.error);
      setDrafts(
        json.data.raws.map((raw, i) => ({
          raw,
          preview: json.data.previews[i],
        })),
      );
      show(`Loaded ${json.data.raws.length} rows from CSV`, 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'CSV parse failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      setCsvText(text);
      void handleCsvParse(text);
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  function removeDraft(index: number) {
    setDrafts((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSaveAll() {
    if (drafts.length === 0) {
      show('Nothing to save — parse first', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/expenses/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expenses: drafts.map((d) => d.raw) }),
      });
      const json = (await res.json()) as ApiResponse<{
        created: unknown[];
        errors: Array<{ index: number; message: string }>;
        count: number;
      }>;
      if (!json.success) throw new Error(json.error);

      const { count, errors } = json.data;
      if (count === 0) {
        throw new Error(errors[0]?.message ?? 'No expenses saved');
      }

      if (errors.length > 0) {
        show(`Saved ${count}, ${errors.length} failed`, 'error');
      } else {
        show(`Saved ${count} expenses`, 'success');
      }
      router.replace('/');
      router.refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  }

  const totalAmount = drafts.reduce((sum, d) => sum + d.preview.totalAmount, 0);

  return (
    <div className="space-y-5">
      <SegmentTabs
        options={[
          { value: 'ai', label: 'AI paste' },
          { value: 'csv', label: 'CSV' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'ai' && (
        <div className="space-y-3 rounded-xl bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" />
            Paste many expenses at once
          </div>
          <Textarea
            placeholder={AI_PLACEHOLDER}
            value={aiText}
            onChange={(e) => setAiText(e.target.value)}
            rows={8}
            className="font-mono text-sm"
          />
          <Button
            type="button"
            className="w-full rounded-xl"
            disabled={loading || !aiText.trim()}
            onClick={() => void handleAiParse()}
          >
            {loading ? 'Parsing…' : 'Parse with AI'}
          </Button>
        </div>
      )}

      {mode === 'csv' && (
        <div className="space-y-3 rounded-xl bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">
            Use exported CSV or columns: expenseDate, totalAmount, category, paidBy, note, splits
          </p>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleFileChange}
          />
          <Button
            type="button"
            variant="outline"
            className="w-full rounded-xl"
            onClick={() => fileRef.current?.click()}
          >
            <FileUp className="h-4 w-4 mr-2" />
            Upload CSV file
          </Button>
          <div className="space-y-2">
            <Label htmlFor="csv-paste">Or paste CSV</Label>
            <Textarea
              id="csv-paste"
              placeholder="expenseDate,totalAmount,category,paidBy,note,splits"
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={6}
              className="font-mono text-xs"
            />
          </div>
          <Button
            type="button"
            className="w-full rounded-xl"
            disabled={loading || !csvText.trim()}
            onClick={() => void handleCsvParse()}
          >
            {loading ? 'Loading…' : 'Preview CSV'}
          </Button>
        </div>
      )}

      {drafts.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Preview ({drafts.length})
            </h3>
            <span className="text-sm font-semibold">{formatCurrency(totalAmount)} total</span>
          </div>

          <ul className="space-y-2 max-h-80 overflow-y-auto">
            {drafts.map((draft, index) => (
              <li
                key={`${draft.preview.note}-${index}`}
                className="flex items-start gap-2 rounded-xl border border-border bg-card p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex justify-between gap-2">
                    <span className="font-semibold truncate">
                      {draft.preview.note || getCategoryLabel(draft.preview.category)}
                    </span>
                    <span className="font-bold text-expense shrink-0">
                      {formatCurrency(draft.preview.totalAmount)}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {new Date(draft.preview.expenseDate).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                    {' · '}
                    {getCategoryLabel(draft.preview.category)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => removeDraft(index)}
                  className="shrink-0 p-1 text-muted-foreground hover:text-destructive"
                  aria-label="Remove"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>

          <Button
            type="button"
            size="lg"
            className="w-full rounded-xl font-bold"
            disabled={saving}
            onClick={() => void handleSaveAll()}
          >
            {saving ? 'Saving…' : `Save all ${drafts.length} expenses`}
          </Button>
        </div>
      )}
    </div>
  );
}
