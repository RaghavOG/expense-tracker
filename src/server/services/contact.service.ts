import { connectDB } from '@/server/db';
import { Contact, type IContact } from '@/server/models/contact.model';
import { sendContactInviteEmail } from '@/lib/email/send-contact-invite';
import { isEmailConfigured } from '@/lib/env';
import type { ContactRecord } from '@/types/contact';

function toRecord(doc: IContact): ContactRecord {
  return {
    id: doc._id.toString(),
    name: doc.name,
    email: doc.email || undefined,
    inviteSentAt: doc.inviteSentAt ? doc.inviteSentAt.toISOString() : undefined,
  };
}

function normalizeEmail(email: string | null | undefined): string | undefined {
  if (email == null || email === '') return undefined;
  return email.trim().toLowerCase();
}

export async function listContacts(userId: string): Promise<ContactRecord[]> {
  await connectDB();
  const docs = await Contact.find({ userId }).sort({ name: 1 }).exec();
  return docs.map(toRecord);
}

export async function createContact(
  userId: string,
  name: string,
  email?: string | null,
): Promise<ContactRecord> {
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

  const doc = await Contact.create({
    userId,
    name: trimmed,
    email: normalizeEmail(email),
  });
  return toRecord(doc);
}

export async function updateContact(
  userId: string,
  id: string,
  input: { email?: string | null },
): Promise<ContactRecord> {
  await connectDB();
  const doc = await Contact.findOne({ _id: id, userId }).exec();
  if (!doc) {
    throw new Error('Contact not found');
  }

  if (input.email !== undefined) {
    doc.email = normalizeEmail(input.email);
    if (!doc.email) {
      doc.email = undefined;
      doc.inviteSentAt = undefined;
    }
  }

  await doc.save();
  return toRecord(doc);
}

export async function deleteContact(userId: string, id: string): Promise<boolean> {
  await connectDB();
  const result = await Contact.deleteOne({ _id: id, userId });
  return result.deletedCount > 0;
}

export async function inviteContact(
  userId: string,
  contactId: string,
  inviterName: string,
): Promise<ContactRecord> {
  if (!isEmailConfigured()) {
    throw new Error('Email is not configured. Set GMAIL_MAIL_ID and GMAIL_APP_PASSWORD in .env');
  }

  await connectDB();
  const doc = await Contact.findOne({ _id: contactId, userId }).exec();
  if (!doc) {
    throw new Error('Contact not found');
  }
  if (!doc.email) {
    throw new Error('Add an email for this person before inviting');
  }

  await sendContactInviteEmail({
    to: doc.email,
    contactName: doc.name,
    inviterName,
  });

  doc.inviteSentAt = new Date();
  await doc.save();
  return toRecord(doc);
}

export async function findContactByName(
  userId: string,
  name: string,
): Promise<ContactRecord | null> {
  await connectDB();
  const doc = await Contact.findOne({
    userId,
    name: { $regex: new RegExp(`^${escapeRegex(name.trim())}$`, 'i') },
  }).exec();
  return doc ? toRecord(doc) : null;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}
