import { describe, expect, it } from 'vitest';
import { computeNetBalances, computePairwiseDebts } from '@/lib/ledgerEngine';
import type { ExpenseResolved } from '@/types/expense';

const baseDate = new Date('2026-01-15');

function expense(
  total: number,
  paidBy: string,
  splits: Array<{ person: string; amount: number }>,
): ExpenseResolved {
  return {
    totalAmount: total,
    category: 'offline_food',
    paidBy,
    splits,
    expenseDate: baseDate,
  };
}

describe('ledgerEngine', () => {
  it('computes net balances for payer and participants', () => {
    const balances = computeNetBalances([
      expense(300, 'You', [
        { person: 'You', amount: 220 },
        { person: 'Pulkit', amount: 80 },
      ]),
    ]);
    expect(balances.You).toBe(80);
    expect(balances.Pulkit).toBe(-80);
  });

  it('settles debts between two people', () => {
    const balances = computeNetBalances([
      expense(300, 'You', [
        { person: 'You', amount: 220 },
        { person: 'Pulkit', amount: 80 },
      ]),
    ]);
    const debts = computePairwiseDebts(balances);
    expect(debts).toEqual([{ from: 'Pulkit', to: 'You', amount: 80 }]);
  });
});
