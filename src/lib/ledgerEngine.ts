import type { ExpenseResolved } from '@/types/expense';

export function computeNetBalances(expenses: ExpenseResolved[]): Record<string, number> {
  const balances: Record<string, number> = {};

  function ensure(p: string) {
    if (!(p in balances)) balances[p] = 0;
  }

  for (const exp of expenses) {
    const { totalAmount, paidBy, splits } = exp;
    ensure(paidBy);
    // payer paid the full amount
    balances[paidBy] += totalAmount;

    for (const sp of splits) {
      ensure(sp.person);
      // each person's share is deducted from their balance
      balances[sp.person] -= sp.amount;
    }
  }

  // Round to cents
  for (const p of Object.keys(balances)) balances[p] = Math.round(balances[p] * 100) / 100;

  return balances;
}

export type SettlementAdjustment = {
  fromPerson: string;
  toPerson: string;
  amount: number;
};

/** Apply recorded settlements: payer (from) reduces debt, receiver (to) reduces credit. */
export function applySettlementsToBalances(
  balances: Record<string, number>,
  settlements: SettlementAdjustment[],
): Record<string, number> {
  const result = { ...balances };

  function ensure(person: string) {
    if (!(person in result)) result[person] = 0;
  }

  for (const s of settlements) {
    ensure(s.fromPerson);
    ensure(s.toPerson);
    result[s.fromPerson] = Math.round((result[s.fromPerson] + s.amount) * 100) / 100;
    result[s.toPerson] = Math.round((result[s.toPerson] - s.amount) * 100) / 100;
  }

  return result;
}

export function computePairwiseDebts(balances: Record<string, number>): Array<{ from: string; to: string; amount: number }> {
  // simple greedy algorithm: debtors (negative) pay creditors (positive)
  const creditors: Array<{ person: string; amount: number }> = [];
  const debtors: Array<{ person: string; amount: number }> = [];
  for (const [person, amt] of Object.entries(balances)) {
    const rounded = Math.round(amt * 100) / 100;
    if (rounded > 0.001) creditors.push({ person, amount: rounded });
    else if (rounded < -0.001) debtors.push({ person, amount: -rounded });
  }

  const result: Array<{ from: string; to: string; amount: number }> = [];
  let i = 0, j = 0;
  while (i < debtors.length && j < creditors.length) {
    const take = Math.min(debtors[i].amount, creditors[j].amount);
    result.push({ from: debtors[i].person, to: creditors[j].person, amount: Math.round(take * 100) / 100 });
    debtors[i].amount = Math.round((debtors[i].amount - take) * 100) / 100;
    creditors[j].amount = Math.round((creditors[j].amount - take) * 100) / 100;
    if (debtors[i].amount < 0.001) i++;
    if (creditors[j].amount < 0.001) j++;
  }
  return result;
}
