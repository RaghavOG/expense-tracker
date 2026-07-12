import { describe, expect, it } from 'vitest';
import {
  getPersonalSpendAmount,
  getUserSplitShare,
  personMatchesSelf,
  resolvePersonLabel,
} from '@/lib/person-match';

describe('personMatchesSelf', () => {
  it('matches display name and You alias', () => {
    expect(personMatchesSelf('You', 'Alex')).toBe(true);
    expect(personMatchesSelf('alex', 'Alex')).toBe(true);
    expect(personMatchesSelf('Sam', 'Alex')).toBe(false);
  });
});

describe('getUserSplitShare', () => {
  it('sums split rows for self including You alias', () => {
    const share = getUserSplitShare(
      {
        splits: [
          { person: 'You', amount: 500 },
          { person: 'Friend', amount: 500 },
        ],
      },
      'Alex',
    );
    expect(share).toBe(500);
  });
});

describe('resolvePersonLabel', () => {
  it('maps You to display name', () => {
    expect(resolvePersonLabel('You', 'Alex')).toBe('Alex');
    expect(resolvePersonLabel('Friend', 'Alex')).toBe('Friend');
  });
});

describe('getPersonalSpendAmount', () => {
  it('counts full amount when payer is self but splits omit them', () => {
    const amount = getPersonalSpendAmount(
      {
        totalAmount: 580,
        paidBy: 'Alex',
        splits: [{ person: 'Friend', amount: 580 }],
      },
      'Alex',
    );
    expect(amount).toBe(580);
  });
});
