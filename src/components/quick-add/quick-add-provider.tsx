'use client';

import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { QuickAddBox } from '@/components/quick-add/quick-add-box';
import { useToast } from '@/components/ui/toast';
import { dateFromDayKey } from '@/lib/expense-dates';
import { emitExpensesChanged, onExpensesChanged } from '@/lib/expense-events';
import { formatCurrency } from '@/lib/format';
import type { QuickEntry } from '@/lib/quick-parse';
import type { ExpenseRecord } from '@/types/expense';
import type { QuickAddData } from '@/types/quick-add-context';

type ApiResponse<T> = { success: true; data: T } | { success: false; error: string };

type QuickAddContextValue = {
  data: QuickAddData;
  openSheet: () => void;
  /** Saves and offers Undo. Resolves to true when everything was stored. */
  saveEntries: (entries: QuickEntry[]) => Promise<boolean>;
};

const QuickAddContext = createContext<QuickAddContextValue | null>(null);

function toPayload(entry: QuickEntry) {
  return {
    totalAmount: entry.amount,
    category: entry.category,
    paidBy: entry.paidBy,
    splits: entry.people.map((person) => ({ person, amount: null })),
    note: entry.note || undefined,
    expenseDate: dateFromDayKey(entry.dateKey).toISOString(),
  };
}

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const json = (await res.json()) as ApiResponse<T>;
  if (!json.success) throw new Error(json.error);
  return json.data;
}

export function QuickAddProvider({
  selfName,
  children,
}: {
  selfName: string;
  children: React.ReactNode;
}) {
  const router = useRouter();
  const { show } = useToast();
  const [open, setOpen] = useState(false);
  const saving = useRef(false);
  const [data, setData] = useState<QuickAddData>({
    selfName,
    contacts: [],
    overrides: [],
    repeats: [],
    amountsByMerchant: {},
    history: {},
  });

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/quick-add', { cache: 'no-store' });
      const json = (await res.json()) as ApiResponse<QuickAddData>;
      if (json.success) setData(json.data);
    } catch {
      // Suggestions are optional: typing and saving still work without them.
    }
  }, []);

  useEffect(() => {
    void load();
    return onExpensesChanged(() => void load());
  }, [load]);

  const openSheet = useCallback(() => setOpen(true), []);

  // Desktop shortcut: N opens quick add unless the user is typing somewhere.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key.toLowerCase() !== 'n' || e.ctrlKey || e.metaKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el?.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return;
      e.preventDefault();
      setOpen(true);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const refresh = useCallback(() => {
    emitExpensesChanged();
    router.refresh();
  }, [router]);

  const undo = useCallback(
    async (ids: string[]) => {
      try {
        const results = await Promise.all(
          ids.map((id) => fetch(`/api/expenses/${id}`, { method: 'DELETE' })),
        );
        if (results.some((r) => !r.ok)) throw new Error('Could not undo everything');
        show('Removed', 'default');
      } catch (e) {
        show(e instanceof Error ? e.message : 'Undo failed', 'error');
      } finally {
        refresh();
      }
    },
    [refresh, show],
  );

  const saveEntries = useCallback(
    async (entries: QuickEntry[]) => {
      // A ref, not state: two fast taps can land before React re-renders.
      if (saving.current || entries.length === 0) return false;
      saving.current = true;
      try {
        let created: ExpenseRecord[];
        let failed = 0;
        if (entries.length === 1) {
          created = [await postJson<ExpenseRecord>('/api/expenses', toPayload(entries[0]))];
        } else {
          const result = await postJson<{ created: ExpenseRecord[]; errors: unknown[] }>(
            '/api/expenses/bulk',
            { expenses: entries.map(toPayload) },
          );
          created = result.created;
          failed = result.errors.length;
        }
        const total = created.reduce((sum, e) => sum + e.totalAmount, 0);
        const what = created.length === 1 ? created[0].note || 'Expense' : `${created.length} expenses`;
        const ids = created.map((e) => e.id);
        show(
          failed > 0
            ? `Saved ${created.length}, ${failed} failed`
            : `${what} · ${formatCurrency(total)} saved`,
          failed > 0 ? 'error' : 'success',
          { label: 'Undo', onClick: () => void undo(ids) },
        );
        setOpen(false);
        refresh();
        return failed === 0;
      } catch (e) {
        show(e instanceof Error ? e.message : 'Save failed', 'error');
        return false;
      } finally {
        saving.current = false;
      }
    },
    [refresh, show, undo],
  );

  const value = useMemo(() => ({ data, openSheet, saveEntries }), [data, openSheet, saveEntries]);

  return (
    <QuickAddContext.Provider value={value}>
      {children}
      <Dialog.Root open={open} onOpenChange={setOpen}>
        <Dialog.Portal>
          <Dialog.Overlay className="fixed inset-0 z-[60] animate-fade-in bg-black/50 backdrop-blur-sm" />
          <Dialog.Content
            aria-describedby={undefined}
            className="fixed inset-x-0 bottom-0 z-[70] mx-auto max-h-[92dvh] w-full max-w-lg animate-sheet-in overflow-y-auto rounded-t-3xl border border-border bg-background p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-lift focus:outline-none sm:bottom-auto sm:top-[12vh] sm:rounded-3xl"
          >
            <div className="mb-4 flex items-center justify-between">
              <Dialog.Title className="text-lg font-bold">Add expense</Dialog.Title>
              <Dialog.Close
                className="flex h-10 w-10 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </Dialog.Close>
            </div>
            <QuickAddBox autoFocus />
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </QuickAddContext.Provider>
  );
}

export function useQuickAdd(): QuickAddContextValue {
  const ctx = useContext(QuickAddContext);
  if (!ctx) throw new Error('useQuickAdd must be used within QuickAddProvider');
  return ctx;
}
