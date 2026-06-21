import { describe, expect, it } from 'vitest';
import { findBatchDuplicate, findDuplicateMatch } from '@/lib/expense-dedup';
import type { ExpenseRecord, ExpenseResolved } from '@/types/expense';

function draft(partial: Partial<ExpenseResolved>): ExpenseResolved {
  return {
    totalAmount: 300,
    category: 'online_food',
    paidBy: 'You',
    splits: [{ person: 'You', amount: 300 }],
    note: 'Subway',
    expenseDate: new Date('2026-06-17T12:00:00'),
    ...partial,
  };
}

function existing(partial: Partial<ExpenseRecord>): ExpenseRecord {
  return {
    id: 'abc123',
    addedAt: new Date('2026-06-17T10:00:00'),
    ...draft(partial),
    ...partial,
  } as ExpenseRecord;
}

describe('findDuplicateMatch', () => {
  it('flags exact duplicate in ledger', () => {
    const match = findDuplicateMatch(
      draft({ note: 'Subway order' }),
      [existing({ note: 'Subway order', totalAmount: 300 })],
    );
    expect(match?.confidence).toBe('exact');
    expect(match?.existingId).toBe('abc123');
  });

  it('returns null when amount differs', () => {
    const match = findDuplicateMatch(
      draft({ totalAmount: 301 }),
      [existing({ totalAmount: 300 })],
    );
    expect(match).toBeNull();
  });
});

describe('findBatchDuplicate', () => {
  it('detects repeated lines in paste', () => {
    const drafts = [
      draft({ note: 'Subway' }),
      draft({ note: 'Subway' }),
    ];
    const match = findBatchDuplicate(1, drafts);
    expect(match?.otherIndex).toBe(0);
  });
});
