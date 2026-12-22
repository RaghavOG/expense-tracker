import { isValidObjectId } from 'mongoose';
import { normalizeIncomeSource } from '@/lib/income-sources';
import { connectDB } from '@/server/db';
import { Income, type IIncome } from '@/server/models/income.model';
import { CreateIncomeSchema } from '@/server/schemas/income.schema';
import type { IncomeRecord } from '@/types/income';
import type { z } from 'zod';

function toRecord(doc: IIncome): IncomeRecord {
  return {
    id: doc._id.toString(),
    amount: doc.amount,
    source: normalizeIncomeSource(doc.source),
    note: doc.note,
    receivedAt: doc.receivedAt,
  };
}

export async function createIncome(
  userId: string,
  input: z.infer<typeof CreateIncomeSchema>,
): Promise<IncomeRecord> {
  await connectDB();
  const parsed = CreateIncomeSchema.parse(input);
  const doc = await Income.create({
    userId,
    amount: parsed.amount,
    source: parsed.source,
    note: parsed.note,
    receivedAt: parsed.receivedAt ?? new Date(),
  });
  return toRecord(doc);
}

export type ListIncomeOptions = {
  from?: Date;
  to?: Date;
  limit?: number;
};

export async function listIncome(
  userId: string,
  options: ListIncomeOptions = {},
): Promise<IncomeRecord[]> {
  await connectDB();
  const filter: Record<string, unknown> = { userId };
  if (options.from || options.to) {
    filter.receivedAt = {};
    if (options.from) {
      (filter.receivedAt as Record<string, Date>).$gte = options.from;
    }
    if (options.to) {
      (filter.receivedAt as Record<string, Date>).$lte = options.to;
    }
  }

  const limit = options.limit ?? 100;
  const docs = await Income.find(filter)
    .select({ amount: 1, source: 1, note: 1, receivedAt: 1 })
    .sort({ receivedAt: -1 })
    .limit(limit)
    .lean()
    .exec();
  return docs.map((doc) =>
    toRecord({
      _id: doc._id,
      amount: doc.amount,
      source: doc.source,
      note: doc.note,
      receivedAt: doc.receivedAt,
    } as IIncome),
  );
}

export async function deleteIncome(userId: string, id: string): Promise<boolean> {
  await connectDB();
  if (!isValidObjectId(id)) return false;
  const result = await Income.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}

export function sumIncome(records: IncomeRecord[]): number {
  return Math.round(records.reduce((s, r) => s + r.amount, 0) * 100) / 100;
}
