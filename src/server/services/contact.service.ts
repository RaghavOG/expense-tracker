import { connectDB } from '@/server/db';
import { Contact, type IContact } from '@/server/models/contact.model';
import type { ContactRecord } from '@/types/contact';

function toRecord(doc: IContact): ContactRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
  };
}

export async function listContacts(userId: string): Promise<ContactRecord[]> {
  await connectDB();
  const docs = await Contact.find({ userId }).sort({ name: 1 }).exec();
  return docs.map(toRecord);
}

export async function createContact(userId: string, name: string): Promise<ContactRecord> {
  await connectDB();
  const trimmed = name.trim();
  if (!trimmed) {
    throw new Error('Name is required');
  }

  const existing = await Contact.findOne({
    userId,
    name: { $regex: new RegExp(`^${escapeRegex(trimmed)}$`, 'i') },
  }).exec();
  if (existing) {
    throw new Error('This person is already in your list');
  }

  const doc = await Contact.create({ userId, name: trimmed });
  return toRecord(doc);
}

export async function deleteContact(userId: string, id: string): Promise<boolean> {
  await connectDB();
  const result = await Contact.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
