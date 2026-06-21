import { normalizeCategory, type ExpenseCategory } from '@/lib/categories';
import { DEFAULT_USER } from '@/lib/constants';
import type { ExpenseRaw } from '@/types/expense';

const MONTHS: Record<string, number> = {
  jan: 0,
  january: 0,
  feb: 1,
  february: 1,
  mar: 2,
  march: 2,
  apr: 3,
  april: 3,
  may: 4,
  jun: 5,
  june: 5,
  jul: 6,
  july: 6,
  aug: 7,
  august: 7,
  sep: 8,
  september: 8,
  oct: 9,
  october: 9,
  nov: 10,
  november: 10,
  dec: 11,
  december: 11,
};

const MERCHANT_CATEGORY: Array<{ pattern: RegExp; category: ExpenseCategory }> = [
  { pattern: /\b(long[\s-]?term\s+spend)\b/i, category: 'long_term_spend' },
  { pattern: /\b(zepto|blinkit|swiggy|zomato|toing|dominos)\b/i, category: 'online_food' },
  { pattern: /\b(subway|canteen)\b/i, category: 'offline_food' },
  { pattern: /\b(uber|rapido|ola)\b/i, category: 'daily_travel' },
];

function coerceAmount(value: unknown): number | undefined {
  if (typeof value === 'number' && Number.isFinite(value) && value > 0) return value;
  if (typeof value === 'string') {
    const m = value.replace(/,/g, '').match(/(\d+(?:\.\d+)?)/);
    if (m) {
      const n = parseFloat(m[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return undefined;
}

function parseFlexibleDate(text: string, refYear = new Date().getFullYear()): Date | undefined {
  const lower = text.toLowerCase();

  const onDate = lower.match(
    /\bon\s+(\d{1,2})\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i,
  );
  if (onDate) {
    const day = parseInt(onDate[1], 10);
    const monthKey = onDate[2].slice(0, 3).toLowerCase();
    const month = MONTHS[monthKey];
    if (month !== undefined) return new Date(refYear, month, day, 12, 0, 0);
  }

  const dayMonth = lower.match(
    /(\d{1,2})\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/i,
  );
  if (dayMonth) {
    const day = parseInt(dayMonth[1], 10);
    const monthKey = dayMonth[2].slice(0, 3).toLowerCase();
    const month = MONTHS[monthKey];
    if (month !== undefined) return new Date(refYear, month, day, 12, 0, 0);
  }

  const monthDay = lower.match(
    /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*(\d{1,2})\b/i,
  );
  if (monthDay) {
    const monthKey = monthDay[1].slice(0, 3).toLowerCase();
    const month = MONTHS[monthKey];
    const day = parseInt(monthDay[2], 10);
    if (month !== undefined) return new Date(refYear, month, day, 12, 0, 0);
  }

  return undefined;
}

function inferCategory(text: string): ExpenseCategory {
  for (const { pattern, category } of MERCHANT_CATEGORY) {
    if (pattern.test(text)) return category;
  }
  return 'misc';
}

function stripDateFragments(text: string): string {
  return text
    .replace(
      /\b(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\s*\d{1,2}\b/gi,
      ' ',
    )
    .replace(
      /\b\d{1,2}\s*(jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|jun(?:e)?|jul(?:y)?|aug(?:ust)?|sep(?:tember)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?)\b/gi,
      ' ',
    )
    .replace(/\bon\s+\d{1,2}\s*\w+\b/gi, ' ');
}

function extractAmount(text: string): number | undefined {
  const rsMatch =
    text.match(/\b(\d+(?:\.\d+)?)\s*rs\b/i) ?? text.match(/\brs\.?\s*(\d+(?:\.\d+)?)\b/i);
  if (rsMatch) {
    const n = parseFloat(rsMatch[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }

  const rupeeMatch = text.match(/₹\s*(\d+(?:\.\d+)?)/);
  if (rupeeMatch) {
    const n = parseFloat(rupeeMatch[1]);
    if (Number.isFinite(n) && n > 0) return n;
  }

  const dashParts = text.split('-').map((p) => p.trim());
  if (dashParts.length > 1) {
    const last = dashParts[dashParts.length - 1];
    const trailing = last.match(/^(\d+(?:\.\d+)?)/);
    if (trailing) {
      const n = parseFloat(trailing[1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }

  const withoutDates = stripDateFragments(text);
  const numbers = [...withoutDates.matchAll(/\b(\d+(?:\.\d+)?)\b/g)]
    .map((m) => parseFloat(m[1]))
    .filter((n) => Number.isFinite(n) && n > 0);

  if (numbers.length === 0) return undefined;
  return Math.max(...numbers);
}

function buildNote(text: string): string {
  return text
    .replace(/\b\d+(?:\.\d+)?\s*rs\b/gi, '')
    .replace(/\brs\.?\s*\d+(?:\.\d+)?\b/gi, '')
    .replace(/\bon\s+\d{1,2}\s*\w+\b/gi, '')
    .replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\s*\d{1,2}\b/gi, '')
    .replace(/\b\d{1,2}\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)\w*\b/gi, '')
    .replace(/\s*-\s*/g, ' · ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Deterministic fallback: one expense per non-empty line. */
export function parseBulkLines(text: string, payer = DEFAULT_USER): ExpenseRaw[] {
  const refYear = new Date().getFullYear();
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  const results: ExpenseRaw[] = [];

  for (const line of lines) {
    const totalAmount = extractAmount(line);
    if (!totalAmount) continue;

    results.push({
      totalAmount,
      category: inferCategory(line),
      paidBy: payer,
      splits: [{ person: payer, amount: null }],
      note: buildNote(line) || line,
      expenseDate: parseFlexibleDate(line, refYear),
    });
  }

  return results;
}

function normalizeSplit(
  raw: unknown,
  payer: string,
): { person: string; amount?: number | null } | null {
  if (typeof raw === 'string' && raw.trim()) {
    return { person: raw.trim(), amount: null };
  }
  if (typeof raw === 'object' && raw !== null) {
    const obj = raw as Record<string, unknown>;
    const person = typeof obj.person === 'string' ? obj.person.trim() : '';
    if (!person) return null;
    const amount =
      typeof obj.amount === 'number'
        ? obj.amount
        : coerceAmount(obj.amount) ?? null;
    return { person, amount };
  }
  return null;
}

function normalizeSplits(raw: unknown, payer: string): Array<{ person: string; amount?: number | null }> {
  if (typeof raw === 'string' && raw.trim()) {
    return [{ person: raw.trim(), amount: null }];
  }
  if (Array.isArray(raw)) {
    const splits = raw.map((item) => normalizeSplit(item, payer)).filter(Boolean) as Array<{
      person: string;
      amount?: number | null;
    }>;
    if (splits.length > 0) return splits;
  }
  return [{ person: payer, amount: null }];
}

/** Coerce common LLM JSON mistakes before Zod validation. */
export function normalizeBulkAiPayload(
  parsed: unknown,
  payer: string,
): { expenses: unknown[] } | null {
  if (typeof parsed !== 'object' || parsed === null) return null;
  const root = parsed as Record<string, unknown>;
  let expenses: unknown[] | undefined = Array.isArray(root.expenses)
    ? root.expenses
    : undefined;

  if (!expenses) {
    if (Array.isArray(root.items)) expenses = root.items;
    else if (Array.isArray(root.data)) expenses = root.data;
    else return null;
  }

  if (expenses.length === 0) return null;

  if (expenses.every((item: unknown) => typeof item === 'string')) {
    return null;
  }

  const normalized = expenses
    .map((item: unknown) => {
      if (typeof item !== 'object' || item === null) return null;
      const obj = item as Record<string, unknown>;

      const totalAmount = coerceAmount(obj.totalAmount ?? obj.amount ?? obj.price);
      if (!totalAmount) return null;

      const categoryRaw =
        typeof obj.category === 'string'
          ? obj.category
          : typeof obj.categoryId === 'string'
            ? obj.categoryId
            : 'misc';

      const paidBy =
        typeof obj.paidBy === 'string' && obj.paidBy.trim()
          ? obj.paidBy.trim()
          : typeof obj.payer === 'string' && obj.payer.trim()
            ? obj.payer.trim()
            : payer;

      const note =
        typeof obj.note === 'string'
          ? obj.note.trim()
          : typeof obj.description === 'string'
            ? obj.description.trim()
            : undefined;

      let expenseDate: string | undefined;
      if (typeof obj.expenseDate === 'string') expenseDate = obj.expenseDate;
      else if (typeof obj.date === 'string') expenseDate = obj.date;

      return {
        totalAmount,
        category: normalizeCategory(categoryRaw),
        paidBy,
        splits: normalizeSplits(obj.splits ?? obj.participants, payer),
        note,
        expenseDate,
      };
    })
    .filter(Boolean);

  if (normalized.length === 0) return null;
  return { expenses: normalized };
}

export function parseExpenseDate(value?: string): Date | undefined {
  if (!value?.trim()) return undefined;
  const iso = new Date(value.trim());
  if (!Number.isNaN(iso.getTime())) return iso;
  return parseFlexibleDate(value);
}
