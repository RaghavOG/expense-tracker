import { normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import { personMatchesSelf } from '@/lib/person-match';
import { matchMerchantFromNote } from '@/lib/quick-merchants';
import type { ExpenseRecord } from '@/types/expense';

/** An expense the user logs often enough to offer as a single tap. */
export type RepeatExpense = { note: string; amount: number; category: ExpenseCategory };

export type QuickSuggestions = {
  repeats: RepeatExpense[];
  /** Merchant id → amounts the user usually pays there. */
  amountsByMerchant: Record<string, number[]>;
  /** Lower-cased note → category it was last filed under. */
  history: Record<string, ExpenseCategory>;
};

const MAX_REPEATS = 6;
const MAX_AMOUNTS = 4;

/** `expenses` must be newest first. Derived on every request, never stored. */
export function buildQuickSuggestions(
  expenses: ExpenseRecord[],
  selfName: string,
): QuickSuggestions {
  const counts = new Map<string, RepeatExpense & { count: number }>();
  const amounts = new Map<string, Map<number, number>>();
  const history: Record<string, ExpenseCategory> = {};

  for (const e of expenses) {
    const note = e.note?.trim();
    if (!note) continue;
    const category = normalizeCategory(e.category);
    const noteKey = note.toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(history, noteKey)) history[noteKey] = category;

    // One tap can't ask who shared it, so only solo expenses are offered for repeating.
    const solo =
      personMatchesSelf(e.paidBy, selfName) &&
      e.splits.every((s) => personMatchesSelf(s.person, selfName));
    if (!solo) continue;

    const key = `${noteKey}|${e.totalAmount}`;
    const seen = counts.get(key);
    if (seen) seen.count += 1;
    else counts.set(key, { note, amount: e.totalAmount, category, count: 1 });

    const merchant = matchMerchantFromNote(note);
    if (merchant) {
      const perAmount = amounts.get(merchant.id) ?? new Map<number, number>();
      perAmount.set(e.totalAmount, (perAmount.get(e.totalAmount) ?? 0) + 1);
      amounts.set(merchant.id, perAmount);
    }
  }

  // Sorts are stable and input is newest first, so ties keep the most recent expense on top.
  const repeats = [...counts.values()]
    .filter((r) => r.count >= 2)
    .sort((a, b) => b.count - a.count)
    .slice(0, MAX_REPEATS)
    .map(({ note, amount, category }) => ({ note, amount, category }));

  const amountsByMerchant = Object.fromEntries(
    [...amounts].map(([id, perAmount]) => [
      id,
      [...perAmount]
        .sort((a, b) => b[1] - a[1])
        .slice(0, MAX_AMOUNTS)
        .map(([amount]) => amount),
    ]),
  );

  return { repeats, amountsByMerchant, history };
}
