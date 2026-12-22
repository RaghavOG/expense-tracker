import { isValidObjectId } from 'mongoose';
import { connectDB } from '@/server/db';
import { Settlement, type ISettlement } from '@/server/models/settlement.model';
import { CreateSettlementSchema } from '@/server/schemas/settlement.schema';
import type { SettlementRecord } from '@/types/settlement';
import type { z } from 'zod';

function toRecord(doc: ISettlement): SettlementRecord {
  return {
    id: doc._id.toString(),
    fromPerson: doc.fromPerson,
    toPerson: doc.toPerson,
    amount: doc.amount,
    note: doc.note,
    createdAt: doc.createdAt,
  };
}

export async function createSettlement(
  userId: string,
  input: z.infer<typeof CreateSettlementSchema>,
): Promise<SettlementRecord> {
  await connectDB();
  const parsed = CreateSettlementSchema.parse(input);
  if (parsed.fromPerson.trim().toLowerCase() === parsed.toPerson.trim().toLowerCase()) {
    throw new Error('From and To must be different people');
  }

  const doc = await Settlement.create({
    userId,
    fromPerson: parsed.fromPerson.trim(),
    toPerson: parsed.toPerson.trim(),
    amount: Math.round(parsed.amount * 100) / 100,
    note: parsed.note?.trim(),
  });
  return toRecord(doc);
}

export async function listSettlements(userId: string, limit = 50): Promise<SettlementRecord[]> {
  await connectDB();
  const docs = await Settlement.find({ userId }).sort({ createdAt: -1 }).limit(limit).exec();
  return docs.map(toRecord);
}

export async function deleteSettlement(userId: string, id: string): Promise<boolean> {
  await connectDB();
  if (!isValidObjectId(id)) return false;
  const result = await Settlement.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}
