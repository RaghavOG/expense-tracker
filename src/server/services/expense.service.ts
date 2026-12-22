import mongoose, { Types } from 'mongoose';
import { normalizeCategory } from '@/lib/categories';
import { mongoEffectiveDateRange } from '@/lib/expense-dates';
import { getPersonalSpendAmount, normalizeExpensePeople } from '@/lib/person-match';
import { resolveSplits } from '@/lib/splitResolver';
import { connectDB } from '@/server/db';
import { Expense, type IExpense } from '@/server/models/expense.model';
import { ExpenseRawSchema } from '@/server/schemas/expense.schema';
import type { ExpenseRaw, ExpenseRecord, ExpenseResolved } from '@/types/expense';

const LIST_PROJECTION = {
  totalAmount: 1,
  category: 1,
  paidBy: 1,
  splits: 1,
  note: 1,
  expenseDate: 1,
  createdAt: 1,
} as const;

type LeanExpense = Pick<
  IExpense,
  'totalAmount' | 'category' | 'paidBy' | 'splits' | 'note' | 'expenseDate' | 'createdAt'
> & {
  _id: Types.ObjectId;
};

function toRecord(doc: LeanExpense | IExpense): ExpenseRecord {
  const legacyDate = doc.expenseDate ?? doc.createdAt;
  return {
    id: doc._id.toString(),
    totalAmount: doc.totalAmount,
    category: doc.category,
    paidBy: doc.paidBy,
    splits: doc.splits.map((s) => ({ person: s.person, amount: s.amount })),
    note: doc.note,
    expenseDate: legacyDate,
    addedAt: doc.createdAt,
  };
}

function toResolved(doc: LeanExpense | IExpense): ExpenseResolved {
  const { id: _id, addedAt: _addedAt, ...rest } = toRecord(doc);
  return rest;
}

function buildFilter(userId: string, options: {
  category?: string;
  search?: string;
  from?: Date;
  to?: Date;
}): Record<string, unknown> {
  const clauses: Record<string, unknown>[] = [{ userId }];

  if (options.category) {
    clauses.push({ category: normalizeCategory(options.category) });
  }

  const dateClause = mongoEffectiveDateRange(options.from, options.to);
  if (dateClause) clauses.push(dateClause);

  if (options.search?.trim()) {
    const q = options.search.trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    clauses.push({
      $or: [
        { note: regex },
        { paidBy: regex },
        { category: regex },
        { 'splits.person': regex },
      ],
    });
  }

  return clauses.length === 1 ? clauses[0] : { $and: clauses };
}

export async function createExpense(
  userId: string,
  raw: ExpenseRaw,
  options?: { displayName?: string },
): Promise<ExpenseRecord> {
  await connectDB();
  const parsed = ExpenseRawSchema.parse(raw);
  let resolved = resolveSplits(parsed);
  if (options?.displayName?.trim()) {
    resolved = normalizeExpensePeople(resolved, options.displayName.trim());
  }

  const doc = await Expense.create({
    userId,
    totalAmount: resolved.totalAmount,
    category: resolved.category,
    paidBy: resolved.paidBy,
    splits: resolved.splits,
    note: resolved.note,
    expenseDate: resolved.expenseDate,
  });
  return toRecord(doc);
}

export async function createExpensesBulk(
  userId: string,
  raws: ExpenseRaw[],
  options?: { displayName?: string },
): Promise<{ created: ExpenseRecord[]; errors: Array<{ index: number; message: string }> }> {
  await connectDB();
  const created: ExpenseRecord[] = [];
  const errors: Array<{ index: number; message: string }> = [];

  for (let index = 0; index < raws.length; index += 1) {
    try {
      const parsed = ExpenseRawSchema.parse(raws[index]);
      let resolved = resolveSplits(parsed);
      if (options?.displayName?.trim()) {
        resolved = normalizeExpensePeople(resolved, options.displayName.trim());
      }

      const doc = await Expense.create({
        userId,
        totalAmount: resolved.totalAmount,
        category: resolved.category,
        paidBy: resolved.paidBy,
        splits: resolved.splits,
        note: resolved.note,
        expenseDate: resolved.expenseDate,
      });
      created.push(toRecord(doc));
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Failed to create expense';
      errors.push({ index, message });
    }
  }

  return { created, errors };
}

export type ListExpensesOptions = {
  category?: string;
  from?: Date;
  to?: Date;
  search?: string;
  /** Default 200. Pass 0 for no cap (totals must never be computed from a capped list). */
  limit?: number;
  sortBy?: 'added' | 'expenseDate';
};

export async function listRecentExpenses(userId: string, limit = 25): Promise<ExpenseRecord[]> {
  await connectDB();
  const docs = await Expense.find({ userId })
    .select(LIST_PROJECTION)
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean<LeanExpense[]>()
    .exec();
  return docs.map(toRecord);
}

export async function listExpensesForMonth(
  userId: string,
  from: Date,
  to: Date,
): Promise<ExpenseRecord[]> {
  await connectDB();
  const docs = await Expense.find(buildFilter(userId, { from, to }))
    .select(LIST_PROJECTION)
    .sort({ expenseDate: -1 })
    .lean<LeanExpense[]>()
    .exec();
  return docs.map(toRecord);
}

export async function listExpenses(
  userId: string,
  options: ListExpensesOptions = {},
): Promise<ExpenseRecord[]> {
  await connectDB();

  const sortField = options.sortBy === 'expenseDate' ? 'expenseDate' : 'createdAt';
  const limit = options.limit ?? 200;
  const docs = await Expense.find(buildFilter(userId, options))
    .select(LIST_PROJECTION)
    // Expenses are stored at midday of their date, so same-day ties need the added time.
    .sort({ [sortField]: -1, createdAt: -1 })
    .limit(limit)
    .lean<LeanExpense[]>()
    .exec();
  return docs.map(toRecord);
}

export async function getExpenseById(
  userId: string,
  id: string,
): Promise<ExpenseRecord | null> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Expense.findOne({ _id: id, userId }).lean<LeanExpense>().exec();
  return doc ? toRecord(doc) : null;
}

export async function updateExpense(
  userId: string,
  id: string,
  raw: ExpenseRaw,
  options?: { displayName?: string },
): Promise<ExpenseRecord> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) {
    throw new Error('Invalid expense id');
  }
  const parsed = ExpenseRawSchema.parse(raw);
  let resolved = resolveSplits(parsed);
  if (options?.displayName?.trim()) {
    resolved = normalizeExpensePeople(resolved, options.displayName.trim());
  }
  const doc = await Expense.findOneAndUpdate(
    { _id: id, userId },
    {
      totalAmount: resolved.totalAmount,
      category: resolved.category,
      paidBy: resolved.paidBy,
      splits: resolved.splits,
      note: resolved.note,
      expenseDate: resolved.expenseDate,
    },
    { new: true },
  )
    .lean<LeanExpense>()
    .exec();
  if (!doc) {
    throw new Error('Expense not found');
  }
  return toRecord(doc);
}

export async function deleteExpense(userId: string, id: string): Promise<boolean> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return false;
  const result = await Expense.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}

export async function getAllResolvedForUser(userId: string): Promise<ExpenseResolved[]> {
  await connectDB();
  const docs = await Expense.find({ userId })
    .select(LIST_PROJECTION)
    .sort({ createdAt: -1 })
    .lean<LeanExpense[]>()
    .exec();
  return docs.map(toResolved);
}

export function sumUserShare(expenses: ExpenseRecord[], person: string): number {
  return Math.round(
    expenses.reduce((sum, exp) => sum + getPersonalSpendAmount(exp, person), 0) * 100,
  ) / 100;
}
