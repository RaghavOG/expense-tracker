'use client';

import { ChevronDown, Repeat2, Sparkles, Users } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CategorySelect } from '@/components/expenses/category-select';
import { MicButton } from '@/components/quick-add/mic-button';
import { useQuickAdd } from '@/components/quick-add/quick-add-provider';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/toast';
import {
  KEYBOARD_VOICE_HINT,
  openKeyboard,
  useVoiceInput,
  type VoiceLang,
} from '@/hooks/use-voice-input';
import { getCategoryColor, getCategoryLabel, normalizeCategory } from '@/lib/categories';
import { addDays, calendarDayKey, dateFromDayKey } from '@/lib/expense-dates';
import { formatCurrency, formatDate } from '@/lib/format';
import { mergeQuickMerchants } from '@/lib/quick-merchants';
import { parseQuickEntries, type QuickEntry } from '@/lib/quick-parse';
import { cn } from '@/lib/utils';
import type { ExpenseResolved } from '@/types/expense';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

const DEFAULT_AMOUNTS = [50, 100, 200, 500];
const AUTO_SAVE_SECONDS = 3;
const LANG_KEY = 'voice-lang';

type QuickAddBoxProps = {
  autoFocus?: boolean;
  initialMerchantId?: string;
};

/** One box for typing, speaking or tapping an expense. Parsing happens locally as you go. */
export function QuickAddBox({ autoFocus, initialMerchantId }: QuickAddBoxProps) {
  const { data, saveEntries } = useQuickAdd();
  const { show } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [text, setText] = useState('');
  /** Corrections made on the preview, by position; they win over the parsed values. */
  const [edits, setEdits] = useState<Record<number, Partial<QuickEntry>>>({});
  const [saving, setSaving] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [lang, setLang] = useState<VoiceLang>('en-IN');
  const [keyboardHint, setKeyboardHint] = useState(false);
  /** Seconds left before a spoken expense saves itself; null when not counting. */
  const [countdown, setCountdown] = useState<number | null>(null);

  const merchants = useMemo(() => mergeQuickMerchants(data.overrides), [data.overrides]);
  const entries = useMemo(
    () => parseQuickEntries(text, data).map((entry, i) => ({ ...entry, ...edits[i] })),
    [text, data, edits],
  );
  const ready = entries.length > 0 && entries.every((e) => e.amount !== null);
  const total = entries.reduce((sum, e) => sum + (e.amount ?? 0), 0);
  const activeMerchant = merchants.find(
    (m) => entries.length === 1 && entries[0].note.toLowerCase() === m.name.toLowerCase(),
  );
  const amountChips =
    (activeMerchant && data.amountsByMerchant[activeMerchant.id]) ?? DEFAULT_AMOUNTS;

  function changeText(next: string) {
    setCountdown(null);
    setText(next);
    if (!next.trim()) setEdits({});
  }

  function edit(index: number, patch: Partial<QuickEntry>) {
    setCountdown(null);
    setEdits((prev) => ({ ...prev, [index]: { ...prev[index], ...patch } }));
  }

  async function save(toSave: QuickEntry[]) {
    setCountdown(null);
    if (saving) return;
    setSaving(true);
    const ok = await saveEntries(toSave);
    setSaving(false);
    if (ok) {
      setText('');
      setEdits({});
    }
  }

  const voice = useVoiceInput({
    onTranscript: changeText,
    onDone: (spoken) => {
      const parsed = parseQuickEntries(spoken, data);
      if (parsed.length > 0 && parsed.every((e) => e.amount !== null)) {
        setCountdown(AUTO_SAVE_SECONDS);
      } else {
        show('Got it. Now add the amount.', 'default');
        inputRef.current?.focus();
      }
    },
    onError: (message) => show(message, 'error'),
  });

  useEffect(() => {
    if (localStorage.getItem(LANG_KEY) === 'hi-IN') setLang('hi-IN');
  }, []);

  useEffect(() => {
    const merchant = initialMerchantId && merchants.find((m) => m.id === initialMerchantId);
    if (merchant) setText((prev) => prev || `${merchant.name} `);
  }, [initialMerchantId, merchants]);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  // The latest save() is kept in a ref so the timer never saves stale values.
  const saveNow = useRef<() => void>(() => undefined);
  saveNow.current = () => void save(entries);
  useEffect(() => {
    if (countdown === null) return;
    const timer = setTimeout(() => {
      if (countdown > 1) setCountdown(countdown - 1);
      else saveNow.current();
    }, 1000);
    return () => clearTimeout(timer);
  }, [countdown]);

  function toggleMic() {
    if (voice.viaKeyboard) {
      changeText('');
      setKeyboardHint(true);
      openKeyboard(inputRef.current);
      return;
    }
    if (voice.listening) {
      voice.stop();
      return;
    }
    changeText('');
    voice.start(lang);
  }

  function toggleLang() {
    const next: VoiceLang = lang === 'en-IN' ? 'hi-IN' : 'en-IN';
    setLang(next);
    localStorage.setItem(LANG_KEY, next);
  }

  function tapAmount(amount: number) {
    // Something to call it already? Then this tap finishes the job.
    if (entries.length === 1 && entries[0].note) void save([{ ...entries[0], amount }]);
    else {
      changeText(`${amount} `);
      inputRef.current?.focus();
    }
  }

  async function parseWithAi() {
    setAiBusy(true);
    try {
      const res = await fetch('/api/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });
      const json = (await res.json()) as ApiResponse<{ preview: ExpenseResolved }>;
      if (!json.success) throw new Error(json.error);
      const p = json.data.preview;
      setEdits({
        0: {
          amount: p.totalAmount,
          category: normalizeCategory(p.category),
          note: p.note ?? entries[0]?.note ?? '',
          paidBy: p.paidBy,
          people: p.splits.map((s) => s.person),
        },
      });
    } catch (e) {
      show(e instanceof Error ? e.message : 'AI could not read that', 'error');
    } finally {
      setAiBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (ready) void save(entries);
          else if (text.trim()) show('Add an amount, e.g. “swiggy 280”', 'error');
        }}
        className="space-y-3"
      >
        <div
          className={cn(
            'flex items-center gap-2 rounded-2xl border bg-card p-2 pl-4 shadow-card transition-colors focus-within:border-primary',
            voice.listening ? 'border-expense' : 'border-border',
          )}
        >
          <input
            ref={inputRef}
            value={text}
            onChange={(e) => changeText(e.target.value)}
            placeholder={voice.listening ? 'Listening…' : 'swiggy 280'}
            aria-label="Describe your expense"
            autoComplete="off"
            enterKeyHint="done"
            maxLength={1000}
            className="h-12 w-full min-w-0 bg-transparent text-lg font-semibold outline-none placeholder:font-medium placeholder:text-muted-foreground/60"
          />
          {voice.supported && (
            <>
              {/* Dictation follows the keyboard's own language, so there is nothing to switch. */}
              {!voice.viaKeyboard && (
                <button
                  type="button"
                  onClick={toggleLang}
                  disabled={voice.listening}
                  aria-label={`Voice language: ${lang === 'en-IN' ? 'English' : 'Hindi'}. Tap to switch.`}
                  className="h-10 shrink-0 rounded-full px-2.5 text-xs font-bold text-muted-foreground hover:bg-muted"
                >
                  {lang === 'en-IN' ? 'EN' : 'हि'}
                </button>
              )}
              <MicButton listening={voice.listening} onClick={toggleMic} />
            </>
          )}
        </div>

        {keyboardHint && !text && (
          <p role="status" className="text-sm font-medium">
            {KEYBOARD_VOICE_HINT}
          </p>
        )}

        {entries.length > 0 && (
          <div className="space-y-2" aria-live="polite">
            {entries.map((entry, i) => (
              <EntryPreview
                key={i}
                entry={entry}
                selfName={data.selfName}
                contacts={data.contacts}
                onEdit={(patch) => edit(i, patch)}
              />
            ))}
          </div>
        )}

        {ready && (
          <div className="flex gap-2">
            {countdown !== null && (
              <Button type="button" variant="outline" size="lg" onClick={() => setCountdown(null)}>
                Wait
              </Button>
            )}
            <Button type="submit" size="lg" className="flex-1" disabled={saving}>
              {saving
                ? 'Saving…'
                : countdown !== null
                  ? `Saving in ${countdown}…`
                  : entries.length > 1
                    ? `Save ${entries.length} · ${formatCurrency(total)}`
                    : `Save ${formatCurrency(total)}`}
            </Button>
          </div>
        )}

        {!ready && entries.length > 0 && !voice.listening && text.trim().includes(' ') && !activeMerchant && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={aiBusy}
            onClick={() => void parseWithAi()}
          >
            <Sparkles className="mr-1.5 h-4 w-4" />
            {aiBusy ? 'Reading…' : 'Can’t find the amount? Ask AI'}
          </Button>
        )}
      </form>

      {!ready && !voice.listening && (
        <div className="grid grid-cols-4 gap-2">
          {amountChips.map((amount) => (
            <button
              key={amount}
              type="button"
              disabled={saving}
              onClick={() => tapAmount(amount)}
              className="h-11 rounded-xl bg-muted text-sm font-bold tabular-nums transition-transform active:scale-95 hover:bg-accent"
            >
              {formatCurrency(amount)}
            </button>
          ))}
        </div>
      )}

      {!text && data.repeats.length > 0 && (
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 scrollbar-none" aria-label="Repeat in one tap">
          {data.repeats.map((r) => (
            <button
              key={`${r.note}-${r.amount}`}
              type="button"
              disabled={saving}
              aria-label={`Add ${r.note} ${formatCurrency(r.amount)} now`}
              onClick={() =>
                void save([
                  {
                    ...r,
                    dateKey: calendarDayKey(new Date()),
                    paidBy: data.selfName,
                    people: [data.selfName],
                  },
                ])
              }
              className="flex h-11 shrink-0 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm font-semibold transition-transform active:scale-95 hover:border-primary/50"
            >
              <Repeat2 className="h-4 w-4 text-primary" />
              <span className="max-w-32 truncate">{r.note}</span>
              <span className="tabular-nums text-muted-foreground">{formatCurrency(r.amount)}</span>
            </button>
          ))}
        </div>
      )}

      {!text && (
        <div className="-mx-1 flex gap-3 overflow-x-auto px-1 pb-1 scrollbar-none" aria-label="Shops">
          {merchants.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                changeText(`${m.name} `);
                inputRef.current?.focus();
              }}
              className="flex w-14 shrink-0 flex-col items-center gap-1.5 transition-transform active:scale-95"
            >
              <span
                className={`flex h-12 w-12 items-center justify-center rounded-2xl ${m.tileClass}`}
              >
                <m.icon className="h-5 w-5" strokeWidth={2.25} />
              </span>
              <span className="w-full truncate text-center text-xs font-medium text-muted-foreground">
                {m.name}
              </span>
            </button>
          ))}
        </div>
      )}

      {!text && (
        <p className="text-sm text-muted-foreground">
          {voice.supported ? 'Type or say' : 'Type'} “uber 150 yesterday” or “dinner 900 split with
          Sam”.{' '}
          <Link href="/add?mode=detail" className="font-semibold text-primary">
            Full form
          </Link>
        </p>
      )}
    </div>
  );
}

const CHIP =
  'inline-flex h-9 items-center gap-1.5 rounded-full border border-border bg-background px-3 text-sm font-medium';

function EntryPreview({
  entry,
  selfName,
  contacts,
  onEdit,
}: {
  entry: QuickEntry;
  selfName: string;
  contacts: string[];
  onEdit: (patch: Partial<QuickEntry>) => void;
}) {
  const [splitOpen, setSplitOpen] = useState(false);
  const today = calendarDayKey(new Date());
  const yesterday = calendarDayKey(addDays(new Date(), -1));
  const others = entry.people.filter((p) => p !== selfName);
  const options = [...new Set([...contacts, ...others])];
  const share = entry.amount !== null ? entry.amount / entry.people.length : 0;

  function togglePerson(name: string) {
    // Whoever paid stays in, or their money would be split without them.
    if (name === entry.paidBy) return;
    onEdit({
      people: entry.people.includes(name)
        ? entry.people.filter((p) => p !== name)
        : [...entry.people, name],
    });
  }

  return (
    <div className="space-y-3 rounded-2xl bg-muted/60 p-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 truncate font-semibold">{entry.note || 'No note'}</p>
        <p
          className={cn(
            'shrink-0 text-xl font-extrabold tabular-nums',
            entry.amount === null && 'text-muted-foreground',
          )}
        >
          {entry.amount === null ? '₹ —' : formatCurrency(entry.amount)}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        <span className={cn(CHIP, 'relative')}>
          <span
            className="h-2.5 w-2.5 rounded-full"
            style={{ backgroundColor: getCategoryColor(entry.category) }}
          />
          {getCategoryLabel(entry.category)}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="absolute inset-0 overflow-hidden rounded-full focus-within:ring-2 focus-within:ring-ring">
            <span className="sr-only">Category</span>
            <CategorySelect
              value={entry.category}
              onChange={(category) => onEdit({ category })}
              className="h-full w-full cursor-pointer opacity-0"
            />
          </span>
        </span>

        <span className={cn(CHIP, 'relative')}>
          {entry.dateKey === today
            ? 'Today'
            : entry.dateKey === yesterday
              ? 'Yesterday'
              : formatDate(dateFromDayKey(entry.dateKey))}
          <ChevronDown className="h-3.5 w-3.5 text-muted-foreground" />
          <span className="absolute inset-0 overflow-hidden rounded-full focus-within:ring-2 focus-within:ring-ring">
            <input
              type="date"
              aria-label="Date"
              max={today}
              value={entry.dateKey}
              onClick={(e) => e.currentTarget.showPicker?.()}
              onChange={(e) => e.target.value && onEdit({ dateKey: e.target.value })}
              className="h-full w-full cursor-pointer opacity-0"
            />
          </span>
        </span>

        <button
          type="button"
          aria-expanded={splitOpen}
          onClick={() => setSplitOpen((v) => !v)}
          className={cn(CHIP, others.length > 0 && 'border-primary/40 bg-primary/10 text-primary')}
        >
          <Users className="h-3.5 w-3.5" />
          {others.length > 0 ? `${others.join(', ')} · ${formatCurrency(share)} each` : 'Split'}
        </button>
      </div>

      {entry.paidBy !== selfName && (
        <p className="text-sm text-muted-foreground">Paid by {entry.paidBy}</p>
      )}

      {splitOpen && (
        <div className="flex flex-wrap gap-2">
          {options.map((name) => {
            const on = entry.people.includes(name);
            return (
              <button
                key={name}
                type="button"
                aria-pressed={on}
                onClick={() => togglePerson(name)}
                className={cn(CHIP, on && 'border-primary bg-primary text-primary-foreground')}
              >
                {name}
              </button>
            );
          })}
          {options.length === 0 && (
            <p className="text-sm text-muted-foreground">
              Write “split with Sam”, or{' '}
              <Link href="/settings#people" className="font-semibold text-primary">
                save people
              </Link>{' '}
              to pick them here.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
