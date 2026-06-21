import { normalizeCategory } from '@/lib/categories';
import { DEFAULT_USER } from '@/lib/constants';
import type { ExpenseRaw } from '@/types/expense';

function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      fields.push(current);
      current = '';
    } else {
      current += ch;
    }
  }
  fields.push(current);
  return fields;
}

function parseSplits(raw: string): Array<{ person: string; amount?: number | null }> {
  if (!raw.trim()) {
    return [{ person: DEFAULT_USER, amount: null }];
  }
  return raw.split(';').map((part) => {
    const trimmed = part.trim();
    const colon = trimmed.lastIndexOf(':');
    if (colon <= 0) {
      return { person: trimmed || DEFAULT_USER, amount: null };
    }
    const person = trimmed.slice(0, colon).trim();
    const amount = parseFloat(trimmed.slice(colon + 1).trim());
    return {
      person: person || DEFAULT_USER,
      amount: Number.isFinite(amount) ? amount : null,
    };
  });
}

function parseDate(value: string): Date | undefined {
  const trimmed = value.trim();
  if (!trimmed) return undefined;
  const d = new Date(trimmed);
  return Number.isNaN(d.getTime()) ? undefined : d;
}

/**
 * Parse exported (or compatible) CSV into expense payloads.
 * Header: id, expenseDate, addedAt, totalAmount, category, paidBy, note, splits
 */
export function csvToExpenses(csv: string): ExpenseRaw[] {
  const lines = csv
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    throw new Error('CSV must include a header row and at least one expense');
  }

  const header = parseCsvLine(lines[0]).map((h) => h.trim().toLowerCase());
  const idx = {
    expenseDate: header.indexOf('expensedate'),
    totalAmount: header.indexOf('totalamount'),
    category: header.indexOf('category'),
    paidBy: header.indexOf('paidby'),
    note: header.indexOf('note'),
    splits: header.indexOf('splits'),
  };

  if (idx.totalAmount < 0 || idx.category < 0 || idx.paidBy < 0) {
    throw new Error('CSV must have totalAmount, category, and paidBy columns');
  }

  const expenses: ExpenseRaw[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = parseCsvLine(lines[i]);
    const totalAmount = parseFloat(cols[idx.totalAmount] ?? '');
    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {
      throw new Error(`Row ${i + 1}: invalid totalAmount`);
    }

    const expenseDate =
      idx.expenseDate >= 0 ? parseDate(cols[idx.expenseDate] ?? '') : undefined;

    expenses.push({
      totalAmount,
      category: normalizeCategory(cols[idx.category] ?? 'misc'),
      paidBy: (cols[idx.paidBy] ?? DEFAULT_USER).trim() || DEFAULT_USER,
      splits: parseSplits(idx.splits >= 0 ? (cols[idx.splits] ?? '') : ''),
      note: idx.note >= 0 ? cols[idx.note]?.trim() || undefined : undefined,
      expenseDate,
    });
  }

  return expenses;
}
