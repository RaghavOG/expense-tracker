import { calendarDayKey } from '@/lib/expense-dates';
import type { ExpenseDedupMatch, BatchDedupMatch } from '@/types/bulk-import';
import type { ExpenseRecord, ExpenseResolved } from '@/types/expense';

const AMOUNT_EPS = 0.01;

function amountsEqual(a: number, b: number): boolean {
  return Math.abs(a - b) < AMOUNT_EPS;
}

function normalizeNote(note?: string): string {
  return (note ?? '')
    .toLowerCase()
    .replace(/\b(rs|inr|₹)\b/gi, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function noteOverlap(a?: string, b?: string): boolean {
  const na = normalizeNote(a);
  const nb = normalizeNote(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  if (na.length >= 3 && nb.length >= 3) {
    return na.includes(nb) || nb.includes(na);
  }
  return false;
}

function merchantToken(note?: string): string | undefined {
  const n = normalizeNote(note);
  const merchants = [
    'zepto',
    'blinkit',
    'swiggy',
    'zomato',
    'toing',
    'subway',
    'dominos',
    'uber',
    'rapido',
  ];
  return merchants.find((m) => n.includes(m));
}

/** Match a draft expense against existing records in the database. */
export function findDuplicateMatch(
  draft: ExpenseResolved,
  existing: ExpenseRecord[],
): ExpenseDedupMatch | null {
  const draftDay = calendarDayKey(draft.expenseDate);
  const draftMerchant = merchantToken(draft.note);

  for (const exp of existing) {
    const expDay = calendarDayKey(exp.expenseDate);
    const sameDay = draftDay === expDay;
    const sameAmount = amountsEqual(draft.totalAmount, exp.totalAmount);
    const sameCategory = draft.category === exp.category;
    const notesMatch = noteOverlap(draft.note, exp.note);
    const merchantsMatch =
      draftMerchant !== undefined && draftMerchant === merchantToken(exp.note);

    if (sameDay && sameAmount && (notesMatch || (sameCategory && merchantsMatch))) {
      return {
        existingId: exp.id,
        existingNote: exp.note,
        existingAmount: exp.totalAmount,
        existingDate: exp.expenseDate,
        confidence: 'exact',
        reason: notesMatch
          ? `Same date, amount, and note as existing entry`
          : `Same date, amount, and merchant (${draftMerchant})`,
      };
    }

    if (sameDay && sameAmount && (sameCategory || merchantsMatch)) {
      return {
        existingId: exp.id,
        existingNote: exp.note,
        existingAmount: exp.totalAmount,
        existingDate: exp.expenseDate,
        confidence: 'likely',
        reason: `Same date (₹${exp.totalAmount}) — check if already logged`,
      };
    }
  }

  return null;
}

/** Detect duplicate within the same pasted batch. */
export function findBatchDuplicate(
  index: number,
  drafts: ExpenseResolved[],
): BatchDedupMatch | null {
  const draft = drafts[index];
  if (!draft) return null;

  const draftDay = calendarDayKey(draft.expenseDate);

  for (let i = 0; i < drafts.length; i += 1) {
    if (i === index) continue;
    const other = drafts[i];
    const sameDay = calendarDayKey(other.expenseDate) === draftDay;
    const sameAmount = amountsEqual(draft.totalAmount, other.totalAmount);
    const notesMatch = noteOverlap(draft.note, other.note);

    if (sameDay && sameAmount && notesMatch) {
      return {
        otherIndex: i,
        reason: `Duplicate of line ${i + 1} in your paste`,
      };
    }
  }

  return null;
}

export function dedupeDateRange(dates: Date[]): { from: Date; to: Date } {
  if (dates.length === 0) {
    const now = new Date();
    const from = new Date(now);
    from.setDate(from.getDate() - 30);
    return { from, to: now };
  }

  const times = dates.map((d) => d.getTime());
  const from = new Date(Math.min(...times));
  const to = new Date(Math.max(...times));
  from.setDate(from.getDate() - 3);
  to.setDate(to.getDate() + 3);
  return { from, to };
}
