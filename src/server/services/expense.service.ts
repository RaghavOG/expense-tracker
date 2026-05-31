import mongoose from 'mongoose';
import { normalizeCategory } from '@/lib/categories';
import { isDateInRange } from '@/lib/expense-dates';
import { getPersonalSpendAmount, normalizeExpensePeople } from '@/lib/person-match';
import { resolveSplits } from '@/lib/splitResolver';
import { connectDB } from '@/server/db';
import { Expense, type IExpense } from '@/server/models/expense.model';
import { findUserById } from '@/server/services/user.service';
import { ExpenseRawSchema } from '@/server/schemas/expense.schema';
import type { ExpenseRaw, ExpenseRecord, ExpenseResolved } from '@/types/expense';

function toRecord(doc: IExpense): ExpenseRecord {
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

function toResolved(doc: IExpense): ExpenseResolved {
  const { id: _id, addedAt: _addedAt, ...rest } = toRecord(doc);
  return rest;
}

export async function createExpense(userId: string, raw: ExpenseRaw): Promise<ExpenseRecord> {
  await connectDB();
  const parsed = ExpenseRawSchema.parse(raw);
  let resolved = resolveSplits(parsed);
  const owner = await findUserById(userId);
  if (owner) {
    resolved = normalizeExpensePeople(resolved, owner.displayName);
  }

  const fiveMinAgo = new Date(Date.now() - 5 * 60 * 1000);
  const duplicate = await Expense.findOne({
    userId,
    totalAmount: resolved.totalAmount,
    paidBy: resolved.paidBy,
    category: resolved.category,
    createdAt: { $gte: fiveMinAgo },
  }).lean();

  if (duplicate) {
    throw new Error('Duplicate expense detected. Same amount, payer, and category within 5 minutes.');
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

export type ListExpensesOptions = {
  category?: string;
  from?: Date;
  to?: Date;
  search?: string;
  limit?: number;
  /** Sort by when saved (default) or expense transaction date */
  sortBy?: 'added' | 'expenseDate';
};

export async function listExpenses(
  userId: string,
  options: ListExpensesOptions = {},
): Promise<ExpenseRecord[]> {
  await connectDB();

  const filter: Record<string, unknown> = { userId };

  if (options.category) {
    filter.category = normalizeCategory(options.category);
  }
  if (options.search?.trim()) {
    const q = options.search.trim();
    const regex = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    filter.$or = [
      { note: regex },
      { paidBy: regex },
      { category: regex },
      { 'splits.person': regex },
    ];
  }

  const sortField = options.sortBy === 'expenseDate' ? 'expenseDate' : 'createdAt';
  const limit = options.limit ?? 200;
  let docs = await Expense.find(filter).sort({ [sortField]: -1 }).limit(limit).exec();
  let records = docs.map(toRecord);

  if (options.from || options.to) {
    records = records.filter((e) =>
      isDateInRange(new Date(e.expenseDate), options.from, options.to),
    );
  }

  return records;
}

export async function getExpenseById(
  userId: string,
  id: string,
): Promise<ExpenseRecord | null> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) return null;
  const doc = await Expense.findOne({ _id: id, userId }).exec();
  return doc ? toRecord(doc) : null;
}

export async function updateExpense(
  userId: string,
  id: string,
  raw: ExpenseRaw,
): Promise<ExpenseRecord> {
  await connectDB();
  if (!mongoose.isValidObjectId(id)) {
    throw new Error('Invalid expense id');
  }
  const parsed = ExpenseRawSchema.parse(raw);
  let resolved = resolveSplits(parsed);
  const owner = await findUserById(userId);
  if (owner) {
    resolved = normalizeExpensePeople(resolved, owner.displayName);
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
  ).exec();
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
  const docs = await Expense.find({ userId }).sort({ createdAt: -1 }).exec();
  return docs.map(toResolved);
}

export function sumUserShare(expenses: ExpenseRecord[], person: string): number {
  return Math.round(
    expenses.reduce((sum, exp) => sum + getPersonalSpendAmount(exp, person), 0) * 100,
  ) / 100;
}
