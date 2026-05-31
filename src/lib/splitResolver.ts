import { ExpenseRawSchema, ExpenseResolvedSchema } from '@/server/schemas/expense.schema';
import type { ExpenseRaw, ExpenseResolved } from '@/types/expense';

function roundToCents(n: number) {
  return Math.round(n * 100) / 100;
}

function resolveExpenseDate(raw: ExpenseRaw): Date {
  return raw.expenseDate ?? raw.createdAt ?? new Date();
}

export function resolveSplits(raw: ExpenseRaw): ExpenseResolved {
  const parsed = ExpenseRawSchema.parse(raw);

  const total = parsed.totalAmount;
  const splits = parsed.splits.map((s) => ({
    person: s.person,
    amount: typeof s.amount === 'number' ? s.amount : null,
  }));

  const definedSum = splits.reduce((s, sp) => s + (sp.amount ?? 0), 0);
  const missing = splits.filter((sp) => sp.amount == null).length;
  let remaining = roundToCents(total - definedSum);

  const resolvedSplits = splits.map((sp) => ({ person: sp.person, amount: sp.amount ?? 0 }));

  if (missing > 0) {
    const per = Math.floor((remaining * 100) / missing) / 100;
    for (let i = 0; i < resolvedSplits.length; i++) {
      if (raw.splits[i].amount == null) {
        resolvedSplits[i].amount = per;
        remaining = roundToCents(remaining - per);
      }
    }
    for (let i = 0; remaining > 0 && i < resolvedSplits.length; i++) {
      if (raw.splits[i].amount == null) {
        resolvedSplits[i].amount = roundToCents(resolvedSplits[i].amount + 0.01);
        remaining = roundToCents(remaining - 0.01);
      }
    }
  }

  const finalSum = roundToCents(resolvedSplits.reduce((s, sp) => s + sp.amount, 0));
  const diff = roundToCents(total - finalSum);
  if (Math.abs(diff) >= 0.005) {
    resolvedSplits[0].amount = roundToCents(resolvedSplits[0].amount + diff);
  }

  const resolved: ExpenseResolved = {
    totalAmount: total,
    category: parsed.category,
    paidBy: parsed.paidBy,
    splits: resolvedSplits.map((s) => ({ person: s.person, amount: roundToCents(s.amount) })),
    note: parsed.note,
    expenseDate: resolveExpenseDate(raw),
  };

  ExpenseResolvedSchema.parse(resolved);
  return resolved;
}
