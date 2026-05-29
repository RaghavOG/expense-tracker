import { describe, expect, it } from 'vitest';
import { resolveSplits } from '@/lib/splitResolver';

describe('resolveSplits', () => {
  it('splits equally when amounts omitted', () => {
    const result = resolveSplits({
      totalAmount: 300,
      category: 'offline_food',
      paidBy: 'You',
      splits: [
        { person: 'You', amount: null },
        { person: 'Alex', amount: null },
      ],
    });
    expect(result.splits).toHaveLength(2);
    const sum = result.splits.reduce((s, x) => s + x.amount, 0);
    expect(sum).toBe(300);
  });

  it('fills one missing share from remainder', () => {
    const result = resolveSplits({
      totalAmount: 300,
      category: 'offline_food',
      paidBy: 'You',
      splits: [
        { person: 'Pulkit', amount: 80 },
        { person: 'You', amount: null },
      ],
    });
    const you = result.splits.find((s) => s.person === 'You');
    expect(you?.amount).toBe(220);
  });

  it('rejects when defined splits exceed total', () => {
    expect(() =>
      resolveSplits({
        totalAmount: 100,
        category: 'misc',
        paidBy: 'You',
        splits: [
          { person: 'A', amount: 60 },
          { person: 'B', amount: 50 },
        ],
      }),
    ).toThrow();
  });
});
