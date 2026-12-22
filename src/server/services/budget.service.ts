import { isValidObjectId } from 'mongoose';
import { connectDB } from '@/server/db';
import { Budget, type IBudget } from '@/server/models/budget.model';
import type { BudgetRecord } from '@/types/budget';

function toRecord(doc: IBudget): BudgetRecord {
  return {
    id: doc._id.toString(),
    userId: doc.userId.toString(),
    category: doc.category as BudgetRecord['category'],
    limitAmount: doc.limitAmount,
    period: 'monthly',
  };
}

export async function listBudgets(userId: string): Promise<BudgetRecord[]> {
  await connectDB();
  const docs = await Budget.find({ userId, period: 'monthly' }).sort({ category: 1 }).exec();
  return docs.map(toRecord);
}

export async function upsertBudget(
  userId: string,
  input: {
    category: BudgetRecord['category'];
    limitAmount: number;
  },
): Promise<BudgetRecord> {
  await connectDB();

  const doc = await Budget.findOneAndUpdate(
    { userId, category: input.category, period: 'monthly' },
    { limitAmount: input.limitAmount },
    { upsert: true, new: true, setDefaultsOnInsert: true },
  ).exec();

  if (!doc) {
    throw new Error('Failed to save budget');
  }

  return toRecord(doc);
}

export async function deleteBudget(userId: string, id: string): Promise<boolean> {
  await connectDB();
  if (!isValidObjectId(id)) return false;
  const result = await Budget.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}
