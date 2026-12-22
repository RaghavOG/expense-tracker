import { describe, expect, it } from 'vitest';
import { safeRedirectPath } from '@/lib/auth/safe-redirect';
import { normalizeCategory } from '@/lib/categories';
import {
  calendarDayKey,
  dateFromDayKey,
  endOfMonth,
  startOfDay,
  startOfMonth,
  startOfPreviousMonth,
} from '@/lib/expense-dates';
import { expensesToCsv } from '@/lib/export-csv';
import { csvToExpenses } from '@/lib/import-csv';
import { buildQuickSuggestions } from '@/lib/quick-suggestions';
import { resolveSplits } from '@/lib/splitResolver';
import { isValidUpiQrDataUrl } from '@/lib/upi';
import type { ExpenseRecord } from '@/types/expense';

const record = (over: Partial<ExpenseRecord>): ExpenseRecord => ({
  id: '1',
  totalAmount: 100,
  category: 'misc',
  paidBy: 'Alex',
  splits: [{ person: 'Alex', amount: 100 }],
  expenseDate: new Date(),
  addedAt: new Date(),
  ...over,
});

describe('India-time calendar', () => {
  // 1 Jan 2027, 01:00 IST = 31 Dec 19:30 UTC.
  const newYear = new Date('2026-12-31T19:30:00Z');
  it('puts late-UTC moments in the right day and month', () => {
    expect(calendarDayKey(newYear)).toBe('2027-01-01');
    expect(startOfDay(newYear).toISOString()).toBe('2026-12-31T18:30:00.000Z');
    expect(startOfMonth(newYear).toISOString()).toBe('2026-12-31T18:30:00.000Z');
    expect(endOfMonth(newYear).toISOString()).toBe('2027-01-31T18:29:59.999Z');
    expect(startOfPreviousMonth(newYear).toISOString()).toBe('2026-11-30T18:30:00.000Z');
    expect(calendarDayKey(dateFromDayKey('2027-01-01'))).toBe('2027-01-01');
  });
});

describe('safeRedirectPath', () => {
  it('allows only same-site paths', () => {
    expect(safeRedirectPath('/expenses?q=1')).toBe('/expenses?q=1');
    for (const bad of [null, '', 'https://evil.com', '//evil.com', '/\\evil.com', '/\t/evil.com', 'javascript:alert(1)']) {
      expect(safeRedirectPath(bad)).toBe('/');
    }
  });
});

describe('CSV round trip', () => {
  it('keeps the category, which is exported as a label', () => {
    expect(normalizeCategory('Short-term / daily needs')).toBe('short_term_daily');
    const [back] = csvToExpenses(expensesToCsv([record({ category: 'online_food', note: 'A, "b"' })]));
    expect(back).toMatchObject({ category: 'online_food', note: 'A, "b"', totalAmount: 100 });
  });
});

describe('resolveSplits', () => {
  it('rounds the total to paise so the shares always add up', () => {
    const r = resolveSplits({
      totalAmount: 100.005,
      category: 'misc',
      paidBy: 'Alex',
      splits: [{ person: 'Alex' }, { person: 'Sam' }, { person: 'Riya' }],
    });
    expect(r.splits.reduce((s, x) => s + Math.round(x.amount * 100), 0)).toBe(
      Math.round(r.totalAmount * 100),
    );
  });
});

describe('buildQuickSuggestions', () => {
  it('offers repeated solo expenses, usual amounts and learned categories', () => {
    const s = buildQuickSuggestions(
      [
        record({ note: 'Swiggy', totalAmount: 280, category: 'family' }),
        record({ note: 'swiggy', totalAmount: 280, category: 'online_food' }),
        record({ note: 'Uber', totalAmount: 95 }),
        record({ note: 'Dinner', splits: [{ person: 'Alex', amount: 50 }, { person: 'Sam', amount: 50 }] }),
        record({ note: 'Dinner', splits: [{ person: 'Alex', amount: 50 }, { person: 'Sam', amount: 50 }] }),
      ],
      'Alex',
    );
    expect(s.repeats).toEqual([{ note: 'Swiggy', amount: 280, category: 'family' }]);
    expect(s.amountsByMerchant).toEqual({ swiggy: [280], uber: [95] });
    expect(s.history.swiggy).toBe('family');
  });
});

describe('isValidUpiQrDataUrl', () => {
  it('rejects markup hidden after the image data (it is embedded in emails)', () => {
    expect(isValidUpiQrDataUrl('data:image/png;base64,iVBORw0KGgo=')).toBe(true);
    expect(isValidUpiQrDataUrl('data:image/png;base64,AA=="><a href="https://evil.com">')).toBe(false);
  });
});
