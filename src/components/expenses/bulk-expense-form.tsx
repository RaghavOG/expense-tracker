'use client';

import { useMemo, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertTriangle, Bot, CheckCircle2, Copy, FileUp, Sparkles, Trash2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { SegmentTabs } from '@/components/ui/segment-tabs';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/components/ui/toast';
import { getCategoryLabel } from '@/lib/categories';
import { formatCurrency } from '@/lib/format';
import type {
  BulkImportAgentItem,
  BulkImportAgentResult,
  BulkImportItemStatus,
} from '@/types/bulk-import';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type BulkMode = 'ai' | 'csv';

const AI_PLACEHOLDER = `Paste a list — one expense per line. Include dates when you can:

15 Jun Swiggy 280 dinner
12 Jun Uber 95 to office
10 Jun Blinkit 450 groceries
Subway 320 online order 8 Jun`;

const STATUS_LABEL: Record<BulkImportItemStatus, string> = {
  new: 'New',
  duplicate: 'Already logged',
  batch_duplicate: 'Repeat in paste',
};

const STATUS_VARIANT: Record<
  BulkImportItemStatus,
  'default' | 'secondary' | 'destructive' | 'outline'
> = {
  new: 'default',
  duplicate: 'secondary',
  batch_duplicate: 'outline',
};

export function BulkExpenseForm() {
  const router = useRouter();
  const { show } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<BulkMode>('ai');
  const [aiText, setAiText] = useState('');
  const [csvText, setCsvText] = useState('');
  const [agentResult, setAgentResult] = useState<BulkImportAgentResult | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const items = agentResult?.items ?? [];

  const selectedItems = useMemo(
    () => items.filter((item) => selected.has(item.index)),
    [items, selected],
  );

  const selectedTotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.preview.totalAmount, 0),
    [selectedItems],
  );

  function applyAgentResult(result: BulkImportAgentResult) {
    setAgentResult(result);
    const defaults = new Set(
      result.items.filter((item) => item.importRecommended).map((item) => item.index),
    );
    setSelected(defaults);
  }

  async function handleAiParse() {
    setLoading(true);
    try {
      const res = await fetch('/api/parse/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText }),
      });
      const json = (await res.json()) as ApiResponse<BulkImportAgentResult>;
      if (!json.success) throw new Error(json.error);
      applyAgentResult(json.data);
      show(`Agent reviewed ${json.data.stats.parsed} expenses`, 'success');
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
      const json = (await res.json()) as ApiResponse<BulkImportAgentResult>;
      if (!json.success) throw new Error(json.error);
      applyAgentResult(json.data);
      show(`Agent reviewed ${json.data.stats.parsed} rows`, 'success');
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

  function toggleSelected(index: number) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function selectOnlyNew() {
    if (!agentResult) return;
    setSelected(
      new Set(agentResult.items.filter((i) => i.importRecommended).map((i) => i.index)),
    );
  }

  function selectAll() {
    setSelected(new Set(items.map((i) => i.index)));
  }

  async function handleSaveSelected() {
    if (selectedItems.length === 0) {
      show('Select at least one expense to save', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/expenses/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expenses: selectedItems.map((i) => i.raw) }),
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

  return (
    <div className="space-y-5">
      <SegmentTabs
        options={[
          { value: 'ai', label: 'AI agent' },
          { value: 'csv', label: 'CSV' },
        ]}
        value={mode}
        onChange={setMode}
      />

      {mode === 'ai' && (
        <div className="space-y-3 rounded-xl bg-card p-4 shadow-card">
          <div className="flex items-center gap-2 text-sm font-semibold text-primary">
            <Sparkles className="h-4 w-4" />
            Agentic bulk import
          </div>
          <p className="text-xs text-muted-foreground">
            Parses your list, checks against existing expenses, applies your quick-add
            categories, and flags duplicates before saving.
          </p>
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
            {loading ? 'Agents working…' : 'Review with agents'}
          </Button>
        </div>
      )}

      {mode === 'csv' && (
        <div className="space-y-3 rounded-xl bg-card p-4 shadow-card">
          <p className="text-sm text-muted-foreground">
            CSV is parsed then run through the same duplicate-check agents.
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
            {loading ? 'Agents working…' : 'Review CSV with agents'}
          </Button>
        </div>
      )}

      {agentResult && items.length > 0 && (
        <div className="space-y-4">
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-2">
            <div className="flex items-start gap-2">
              <Bot className="h-5 w-5 text-primary shrink-0 mt-0.5" />
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold">Agent summary</p>
                <p className="text-sm text-muted-foreground">{agentResult.review.summary}</p>
              </div>
            </div>
            {agentResult.review.warnings.length > 0 && (
              <ul className="space-y-1 text-xs text-amber-700 dark:text-amber-400">
                {agentResult.review.warnings.map((w) => (
                  <li key={w} className="flex gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    {w}
                  </li>
                ))}
              </ul>
            )}
            {agentResult.review.tips.length > 0 && (
              <ul className="text-xs text-muted-foreground space-y-0.5">
                {agentResult.review.tips.map((t) => (
                  <li key={t}>• {t}</li>
                ))}
              </ul>
            )}
            <p className="text-xs text-muted-foreground">
              Checked {agentResult.stats.existingChecked} existing expenses in date range
            </p>
          </div>

          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h3 className="text-sm font-bold uppercase tracking-wide text-muted-foreground">
              Preview ({selectedItems.length}/{items.length} selected)
            </h3>
            <span className="text-sm font-semibold">{formatCurrency(selectedTotal)}</span>
          </div>

          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={selectOnlyNew}>
              New only
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={selectAll}>
              Select all
            </Button>
          </div>

          <ul className="space-y-2 max-h-96 overflow-y-auto">
            {items.map((item) => (
              <AgentItemRow
                key={item.index}
                item={item}
                checked={selected.has(item.index)}
                onToggle={() => toggleSelected(item.index)}
                onRemove={() => {
                  setAgentResult((prev) => {
                    if (!prev) return prev;
                    const nextItems = prev.items.filter((i) => i.index !== item.index);
                    return { ...prev, items: nextItems };
                  });
                  setSelected((prev) => {
                    const next = new Set(prev);
                    next.delete(item.index);
                    return next;
                  });
                }}
              />
            ))}
          </ul>

          <Button
            type="button"
            size="lg"
            className="w-full rounded-xl font-bold"
            disabled={saving || selectedItems.length === 0}
            onClick={() => void handleSaveSelected()}
          >
            {saving
              ? 'Saving…'
              : `Save ${selectedItems.length} selected expense${selectedItems.length === 1 ? '' : 's'}`}
          </Button>
        </div>
      )}
    </div>
  );
}

function AgentItemRow({
  item,
  checked,
  onToggle,
  onRemove,
}: {
  item: BulkImportAgentItem;
  checked: boolean;
  onToggle: () => void;
  onRemove: () => void;
}) {
  const StatusIcon =
    item.status === 'new' ? CheckCircle2 : item.status === 'duplicate' ? Copy : AlertTriangle;

  return (
    <li
      className={`flex items-start gap-2 rounded-xl border p-3 ${
        item.status === 'new'
          ? 'border-border bg-card'
          : 'border-amber-200 bg-amber-50/50 dark:border-amber-900 dark:bg-amber-950/20'
      }`}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={onToggle}
        className="mt-1 rounded border-border"
        aria-label={`Include expense ${item.index + 1}`}
      />
      <div className="min-w-0 flex-1">
        <div className="flex justify-between gap-2 items-start">
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold truncate">
                {item.preview.note || getCategoryLabel(item.preview.category)}
              </span>
              <Badge variant={STATUS_VARIANT[item.status]} className="text-[10px] shrink-0">
                <StatusIcon className="h-3 w-3 mr-1" />
                {STATUS_LABEL[item.status]}
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              {new Date(item.preview.expenseDate).toLocaleDateString('en-IN', {
                day: 'numeric',
                month: 'short',
                year: 'numeric',
              })}
              {' · '}
              {getCategoryLabel(item.preview.category)}
            </p>
            {(item.agentNote || item.duplicateOf) && (
              <p className="text-xs text-amber-700 dark:text-amber-400 mt-1">
                {item.agentNote ?? item.duplicateOf?.reason}
              </p>
            )}
          </div>
          <span className="font-bold text-expense shrink-0">
            {formatCurrency(item.preview.totalAmount)}
          </span>
        </div>
      </div>
      <button
        type="button"
        onClick={onRemove}
        className="shrink-0 p-1 text-muted-foreground hover:text-destructive"
        aria-label="Remove"
      >
        <Trash2 className="h-4 w-4" />
      </button>
    </li>
  );
}
