import { ExpenseRawSchema, ExpenseResolvedSchema } from '@/server/schemas/expense.schema';
import type { ExpenseRaw, ExpenseResolved } from '@/types/expense';

function roundToCents(n: number) {
  return Math.round(n * 100) / 100;
}

export function resolveSplits(raw: ExpenseRaw): ExpenseResolved {
  // validate basic shape
  const parsed = ExpenseRawSchema.parse(raw);

  const total = parsed.totalAmount;
  const splits = parsed.splits.map(s => ({ person: s.person, amount: typeof s.amount === 'number' ? s.amount : null }));

  const definedSum = splits.reduce((s, sp) => s + (sp.amount ?? 0), 0);
  const missing = splits.filter(sp => sp.amount == null).length;
  let remaining = roundToCents(total - definedSum);

  const resolvedSplits = splits.map(sp => ({ person: sp.person, amount: sp.amount ?? 0 }));

  if (missing > 0) {
    const per = Math.floor((remaining * 100) / missing) / 100; // floor to cents
    for (let i = 0; i < resolvedSplits.length; i++) {
      if (raw.splits[i].amount == null) {
        resolvedSplits[i].amount = per;
        remaining = roundToCents(remaining - per);
      }
    }
    // distribute leftover cents
    for (let i = 0; remaining > 0 && i < resolvedSplits.length; i++) {
      if (raw.splits[i].amount == null) {
        resolvedSplits[i].amount = roundToCents(resolvedSplits[i].amount + 0.01);
        remaining = roundToCents(remaining - 0.01);
      }
    }
  }

  // final adjustment if small rounding error
  const finalSum = roundToCents(resolvedSplits.reduce((s, sp) => s + sp.amount, 0));
  const diff = roundToCents(total - finalSum);
  if (Math.abs(diff) >= 0.005) {
    // if still mismatch, adjust the first split
    resolvedSplits[0].amount = roundToCents(resolvedSplits[0].amount + diff);
  }

  const resolved = {
    totalAmount: total,
    category: parsed.category,
    paidBy: parsed.paidBy,
    splits: resolvedSplits.map(s => ({ person: s.person, amount: roundToCents(s.amount) })),
    note: parsed.note,
    createdAt: parsed.createdAt ?? new Date(),
  } as ExpenseResolved;

  // validate final
  ExpenseResolvedSchema.parse(resolved);
  return resolved;
}
