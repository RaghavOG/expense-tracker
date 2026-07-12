'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, Check, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Stepper } from '@/components/ui/stepper';
import { CategorySelect } from '@/components/expenses/category-select';
import { QuickMerchantGrid } from '@/components/expenses/quick-merchant-grid';
import { buildPersonOptions, PersonSelect } from '@/components/expenses/person-select';
import { useQuickMerchants } from '@/hooks/use-quick-merchants';
import { DEFAULT_USER, type ExpenseCategory } from '@/lib/constants';
import { resolvePersonLabel } from '@/lib/person-match';
import {
  getQuickMerchant,
  matchMerchantFromNote,
  type QuickMerchant,
} from '@/lib/quick-merchants';
import { getCategoryLabel, normalizeCategory } from '@/lib/categories';
import { selectAuthUser } from '@/store/auth-slice';
import { useAppSelector } from '@/store/hooks';
import type { ContactRecord, PersonOption } from '@/types/contact';
import type { ExpenseRaw, ExpenseRecord } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type ExpenseStepperFormProps = {
  initialMerchantId?: string;
  expenseId?: string;
  initialRecord?: ExpenseRecord;
  defaultDisplayName?: string;
  quickStart?: boolean;
};

export function ExpenseStepperForm({
  initialMerchantId,
  expenseId,
  initialRecord,
  defaultDisplayName,
  quickStart = false,
}: ExpenseStepperFormProps) {
  const router = useRouter();
  const { show } = useToast();
  const authUser = useAppSelector(selectAuthUser);
  const { merchants, overrides } = useQuickMerchants();
  const amountRef = useRef<HTMLInputElement>(null);
  const isEdit = Boolean(expenseId);

  const preset = initialMerchantId ? getQuickMerchant(initialMerchantId, overrides) : undefined;
  const isQuick = quickStart && Boolean(preset) && !isEdit;

  const steps = isQuick ? ['Amount'] : isEdit ? ['Amount', 'Save'] : ['Where', 'Amount', 'Save'];
  const [step, setStep] = useState(isEdit ? 0 : 0);

  const [merchant, setMerchant] = useState<QuickMerchant | undefined>(
    preset ?? (initialRecord ? matchRecordMerchant(initialRecord, overrides) : undefined),
  );
  const [category, setCategory] = useState<ExpenseCategory>(
    preset?.category ?? normalizeCategory(initialRecord?.category ?? 'misc'),
  );
  const [totalAmount, setTotalAmount] = useState(
    initialRecord ? String(initialRecord.totalAmount) : '',
  );
  const [expenseDate, setExpenseDate] = useState(() =>
    initialRecord
      ? new Date(initialRecord.expenseDate).toISOString().slice(0, 10)
      : new Date().toISOString().slice(0, 10),
  );
  const [note, setNote] = useState(initialRecord?.note ?? preset?.name ?? '');
  const [paidBy, setPaidBy] = useState(initialRecord?.paidBy ?? DEFAULT_USER);
  const [selfName, setSelfName] = useState(defaultDisplayName ?? '');
  const [contacts, setContacts] = useState<ContactRecord[]>([]);
  const [people, setPeople] = useState<PersonOption[]>([]);
  const [showSplit, setShowSplit] = useState(false);
  const [participants, setParticipants] = useState<{ person: string; amount: string }[]>([
    { person: DEFAULT_USER, amount: '' },
  ]);
  const [loading, setLoading] = useState(false);
  const [aiText, setAiText] = useState('');
  const [showAi, setShowAi] = useState(false);

  const amountStep = isQuick || isEdit ? 0 : 1;
  const saveStep = steps.length - 1;
  const onAmountStep = step === amountStep;
  const onSaveStep = step === saveStep && saveStep > amountStep;

  useEffect(() => {
    if (!initialMerchantId || isEdit) return;
    const m = getQuickMerchant(initialMerchantId, overrides);
    if (!m) return;
    setMerchant(m);
    setCategory(m.category);
    setNote(m.name);
  }, [initialMerchantId, overrides, isEdit]);

  useEffect(() => {
    const name = defaultDisplayName || authUser?.displayName;
    if (!name) return;
    setSelfName(name);
    if (!isEdit && !initialRecord) {
      setPaidBy(name);
      setParticipants([{ person: name, amount: '' }]);
    }
  }, [authUser?.displayName, defaultDisplayName, isEdit, initialRecord]);

  useEffect(() => {
    if (!showSplit) return;
    void fetch('/api/contacts')
      .then((r) => r.json())
      .then((json: ApiResponse<{ contacts: ContactRecord[]; selfName: string }>) => {
        if (!json.success) return;
        setContacts(json.data.contacts);
        setSelfName((prev) => prev || json.data.selfName);
      })
      .catch(() => undefined);
  }, [showSplit]);

  useEffect(() => {
    const extra = [paidBy, ...participants.map((p) => p.person)].filter(Boolean) as string[];
    setPeople(buildPersonOptions(selfName || defaultDisplayName || DEFAULT_USER, contacts, extra));
  }, [selfName, defaultDisplayName, contacts, paidBy, participants]);

  useEffect(() => {
    if (onAmountStep) amountRef.current?.focus();
  }, [onAmountStep, step]);

  function selectMerchant(m: QuickMerchant) {
    setMerchant(m);
    setCategory(m.category);
    setNote(m.name);
    setStep(1);
  }

  function buildRaw(): ExpenseRaw {
    const total = parseFloat(totalAmount);
    if (!Number.isFinite(total) || total <= 0) {
      throw new Error('Enter a valid amount');
    }
    const self = (selfName || defaultDisplayName || '').trim();
    const label = (name: string) => resolvePersonLabel(name, self || DEFAULT_USER);
    const payer = label(paidBy.trim() || self || DEFAULT_USER);
    const splitPeople = showSplit
      ? participants.map((p) => label(p.person)).filter(Boolean)
      : [payer];

    if (splitPeople.length === 0) {
      throw new Error('Add at least one person');
    }

    return {
      totalAmount: total,
      category,
      paidBy: payer,
      splits: splitPeople.map((person) => ({ person, amount: null })),
      note: note.trim() || merchant?.name || undefined,
      expenseDate: new Date(`${expenseDate}T12:00:00`),
    };
  }

  async function handleSave() {
    setLoading(true);
    try {
      const raw = buildRaw();
      const url = isEdit ? `/api/expenses/${expenseId}` : '/api/expenses';
      const res = await fetch(url, {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(raw),
      });
      const json = (await res.json()) as ApiResponse<unknown>;
      if (!json.success) throw new Error(json.error);
      show(isEdit ? 'Updated' : `${formatCurrencyShort(raw.totalAmount)} saved`, 'success');
      router.replace('/');
      router.refresh();
    } catch (e) {
      show(e instanceof Error ? e.message : 'Save failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  async function handleAiParse() {
    setLoading(true);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: aiText, defaultPayer: paidBy }),
      });
      const json = (await res.json()) as ApiResponse<{
        preview: { totalAmount: number; category: string; note?: string; paidBy: string };
      }>;
      if (!json.success) throw new Error(json.error);
      setTotalAmount(String(json.data.preview.totalAmount));
      setCategory(normalizeCategory(json.data.preview.category));
      setNote(json.data.preview.note ?? '');
      setPaidBy(json.data.preview.paidBy);
      setStep(amountStep);
      setShowAi(false);
      show('Parsed — check amount', 'success');
    } catch (e) {
      show(e instanceof Error ? e.message : 'Parse failed', 'error');
    } finally {
      setLoading(false);
    }
  }

  function validateAmount(): boolean {
    const total = parseFloat(totalAmount);
    if (!Number.isFinite(total) || total <= 0) {
      show('Enter amount', 'error');
      return false;
    }
    return true;
  }

  function handlePrimary() {
    if (onAmountStep) {
      if (!validateAmount()) return;
      if (step < saveStep) {
        setStep(step + 1);
        return;
      }
    }
    void handleSave();
  }

  return (
    <div className="space-y-6">
      {steps.length > 1 && <Stepper steps={steps} current={step} />}

      {/* Pick merchant */}
      {step === 0 && !isQuick && !isEdit && (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-bold tracking-tight">Where did you spend?</h2>
            <p className="text-sm text-muted-foreground mt-0.5">Tap one — amount comes next</p>
          </div>
          <QuickMerchantGrid
            merchants={merchants}
            selectedId={merchant?.id}
            onSelect={selectMerchant}
            showCustomizeLink
          />
          <button
            type="button"
            onClick={() => setStep(1)}
            className="w-full rounded-xl border border-dashed border-border py-3 text-sm font-medium text-muted-foreground active:scale-[0.98] transition-transform"
          >
            Other / custom category →
          </button>
          <button
            type="button"
            onClick={() => setShowAi((v) => !v)}
            className="flex w-full items-center justify-center gap-2 text-sm font-medium text-primary"
          >
            <Sparkles className="h-4 w-4" />
            {showAi ? 'Hide AI entry' : 'Type naturally with AI'}
          </button>
          {showAi && (
            <div className="space-y-2 rounded-xl bg-card p-4 shadow-card">
              <Textarea
                placeholder='e.g. "Swiggy 280, split with Jordan"'
                value={aiText}
                onChange={(e) => setAiText(e.target.value)}
                rows={2}
              />
              <Button
                type="button"
                variant="secondary"
                className="w-full rounded-xl"
                disabled={loading || !aiText.trim()}
                onClick={() => void handleAiParse()}
              >
                Parse with AI
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Amount */}
      {onAmountStep && (isQuick || isEdit || step > 0) && (
        <div className="space-y-5">
          {merchant && (
            <div className="flex items-center gap-3 rounded-xl bg-card p-3 shadow-card">
              <span
                className={`flex h-11 w-11 items-center justify-center rounded-xl ${merchant.tileClass}`}
              >
                <merchant.icon className="h-5 w-5" strokeWidth={2.25} />
              </span>
              <div>
                <p className="font-bold">{merchant.name}</p>
                <p className="text-xs text-muted-foreground">{getCategoryLabel(category)}</p>
              </div>
            </div>
          )}

          {!merchant && !isQuick && (
            <div className="space-y-2">
              <Label>Category</Label>
              <CategorySelect value={category} onChange={setCategory} />
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="amount" className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Amount
            </Label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-2xl font-bold text-muted-foreground">
                ₹
              </span>
              <Input
                ref={amountRef}
                id="amount"
                type="number"
                inputMode="decimal"
                min="0"
                step="1"
                placeholder="0"
                value={totalAmount}
                onChange={(e) => setTotalAmount(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handlePrimary();
                }}
                className="h-16 pl-12 text-3xl font-bold tracking-tight rounded-xl border-0 bg-card shadow-card"
              />
            </div>
          </div>

          <div className="grid grid-cols-4 gap-2">
            {[50, 100, 200, 500].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setTotalAmount(String(n))}
                className="rounded-xl bg-muted py-2.5 text-sm font-bold active:scale-[0.97] transition-transform"
              >
                ₹{n}
              </button>
            ))}
          </div>

          {isQuick && (
            <p className="text-center text-xs text-muted-foreground">
              Today · {getCategoryLabel(category)}
            </p>
          )}
        </div>
      )}

      {/* Confirm */}
      {onSaveStep && (
        <div className="space-y-4">
          <div className="rounded-xl bg-card p-4 shadow-card space-y-3">
            <div className="flex justify-between items-baseline">
              <span className="text-sm text-muted-foreground">Amount</span>
              <span className="text-2xl font-bold text-expense">₹{totalAmount}</span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">For</span>
              <span className="font-semibold">
                {note || merchant?.name || getCategoryLabel(category)}
              </span>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={expenseDate}
              onChange={(e) => setExpenseDate(e.target.value)}
              className="rounded-xl"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowSplit((v) => !v)}
            className="text-sm font-semibold text-primary"
          >
            {showSplit ? 'Hide split' : 'Split with someone?'}
          </button>

          {showSplit && (
            <div className="space-y-2 rounded-xl border border-border p-3">
              <Label>Paid by</Label>
              <PersonSelect value={paidBy} onChange={setPaidBy} people={people} />
              {participants.map((row, i) => (
                <PersonSelect
                  key={i}
                  value={row.person}
                  onChange={(name) =>
                    setParticipants((rows) =>
                      rows.map((r, j) => (j === i ? { ...r, person: name } : r)),
                    )
                  }
                  people={people}
                />
              ))}
            </div>
          )}
        </div>
      )}

      {(onAmountStep || onSaveStep) && (
        <div className="flex gap-3 pt-2">
          {step > 0 && !isQuick && (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="rounded-xl"
              onClick={() => setStep(step - 1)}
            >
              <ArrowLeft className="h-4 w-4 mr-1" />
              Back
            </Button>
          )}
          <Button
            type="button"
            size="lg"
            className="flex-1 rounded-xl font-bold"
            disabled={loading}
            onClick={handlePrimary}
          >
            {loading ? (
              'Saving…'
            ) : onSaveStep || (isQuick && onAmountStep) ? (
              <>
                <Check className="h-4 w-4 mr-1" />
                Save
              </>
            ) : (
              <>
                Next
                <ArrowRight className="h-4 w-4 ml-1" />
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}

function matchRecordMerchant(
  record: ExpenseRecord,
  overrides: Parameters<typeof matchMerchantFromNote>[1],
): QuickMerchant | undefined {
  return matchMerchantFromNote(record.note, overrides);
}

function formatCurrencyShort(n: number): string {
  return `₹${n.toLocaleString('en-IN')}`;
}
