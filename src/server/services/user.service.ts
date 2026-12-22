import bcrypt from 'bcryptjs';
import {
  createPasswordResetToken,
  hashPasswordResetToken,
} from '@/lib/auth/password-reset-token';
import {
  CATEGORY_LABELS,
  EXPENSE_CATEGORIES,
  type ExpenseCategory,
} from '@/lib/categories';
import { sanitizeExcludedCategories } from '@/lib/category-spend-settings';
import { sendPasswordResetEmail } from '@/lib/email/send-password-reset';
import { isPasswordResetEmailConfigured } from '@/lib/env';
import { connectDB } from '@/server/db';
import { Contact } from '@/server/models/contact.model';
import { Expense } from '@/server/models/expense.model';
import { Settlement } from '@/server/models/settlement.model';
import { User, type IUser } from '@/server/models/user.model';
import type { CategorySpendSetting } from '@/types/category-spend';

const SALT_ROUNDS = 10;

export type UserPublic = {
  id: string;
  email: string;
  displayName: string;
  upiId?: string;
  upiQrDataUrl?: string;
};

function toPublic(doc: IUser): UserPublic {
  return {
    id: doc._id.toString(),
    email: doc.email,
    displayName: doc.displayName,
    upiId: doc.upiId || undefined,
    upiQrDataUrl: doc.upiQrDataUrl || undefined,
  };
}

export async function registerUser(input: {
  email: string;
  password: string;
  displayName: string;
}): Promise<UserPublic> {
  await connectDB();
  const email = input.email.trim().toLowerCase();
  const displayName = input.displayName.trim();

  const existing = await User.findOne({ email }).exec();
  if (existing) {
    throw new Error('An account with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, SALT_ROUNDS);
  const doc = await User.create({
    email,
    passwordHash,
    displayName,
  });

  return toPublic(doc);
}

export async function authenticateUser(
  email: string,
  password: string,
): Promise<UserPublic | null> {
  await connectDB();
  const doc = await User.findOne({ email: email.trim().toLowerCase() }).exec();
  if (!doc) return null;

  const match = await bcrypt.compare(password, doc.passwordHash);
  if (!match) return null;

  return toPublic(doc);
}

export async function findUserById(id: string): Promise<UserPublic | null> {
  await connectDB();
  const doc = await User.findById(id).exec();
  return doc ? toPublic(doc) : null;
}

export async function updateDisplayName(
  userId: string,
  displayName: string,
): Promise<UserPublic> {
  return updateProfile(userId, { displayName });
}

export async function updateProfile(
  userId: string,
  input: {
    displayName?: string;
    upiId?: string | null;
    upiQrDataUrl?: string | null;
  },
): Promise<UserPublic> {
  await connectDB();
  const doc = await User.findById(userId).exec();
  if (!doc) {
    throw new Error('User not found');
  }

  if (input.displayName !== undefined) {
    const next = input.displayName.trim();
    if (!next) throw new Error('Display name is required');
    if (next !== doc.displayName) {
      await renameSelfInRecords(userId, doc.displayName, next);
      doc.displayName = next;
    }
  }

  if (input.upiId !== undefined) {
    const next = input.upiId?.trim() ?? '';
    if (next) {
      doc.upiId = next;
    } else {
      doc.set('upiId', undefined);
    }
  }

  if (input.upiQrDataUrl !== undefined) {
    const next = input.upiQrDataUrl?.trim() ?? '';
    if (next) {
      doc.upiQrDataUrl = next;
    } else {
      doc.set('upiQrDataUrl', undefined);
    }
  }

  await doc.save();
  return toPublic(doc);
}

/**
 * Expenses and settlements store people by name, so a new display name has to be applied to
 * them too. Otherwise the user's own past spending drops out of every total and balance.
 */
async function renameSelfInRecords(userId: string, from: string, to: string): Promise<void> {
  if (from.toLowerCase() !== to.toLowerCase()) {
    const contacts = await Contact.find({ userId }).select('name').lean().exec();
    if (contacts.some((c) => c.name.trim().toLowerCase() === to.toLowerCase())) {
      throw new Error('Someone in your people list already has this name');
    }
  }
  await Promise.all([
    Expense.updateMany({ userId, paidBy: from }, { $set: { paidBy: to } }).exec(),
    Expense.updateMany(
      { userId, 'splits.person': from },
      { $set: { 'splits.$[self].person': to } },
      { arrayFilters: [{ 'self.person': from }] },
    ).exec(),
    Settlement.updateMany({ userId, fromPerson: from }, { $set: { fromPerson: to } }).exec(),
    Settlement.updateMany({ userId, toPerson: from }, { $set: { toPerson: to } }).exec(),
  ]);
}

export async function getExcludedFromOverallSpend(userId: string): Promise<ExpenseCategory[]> {
  await connectDB();
  const doc = await User.findById(userId).select('excludeFromOverallSpend').lean().exec();
  if (!doc) return [];
  return sanitizeExcludedCategories(doc.excludeFromOverallSpend ?? []);
}

export function buildCategorySpendSettings(
  excluded: readonly ExpenseCategory[],
): CategorySpendSetting[] {
  const excludedSet = new Set(excluded);
  return EXPENSE_CATEGORIES.map((category) => ({
    category,
    label: CATEGORY_LABELS[category],
    includeInOverall: !excludedSet.has(category),
  }));
}

export async function getCategorySpendSettings(userId: string): Promise<CategorySpendSetting[]> {
  const excluded = await getExcludedFromOverallSpend(userId);
  return buildCategorySpendSettings(excluded);
}

export async function updateCategorySpendSettings(
  userId: string,
  updates: Array<{ category: ExpenseCategory; includeInOverall: boolean }>,
): Promise<CategorySpendSetting[]> {
  await connectDB();

  const excluded = sanitizeExcludedCategories(
    updates.filter((s) => !s.includeInOverall).map((s) => s.category),
  );

  const doc = await User.findByIdAndUpdate(
    userId,
    { $set: { excludeFromOverallSpend: excluded } },
    { new: true, runValidators: true },
  ).exec();

  if (!doc) {
    throw new Error('User not found');
  }

  return buildCategorySpendSettings(excluded);
}

export async function getMonthlyIncomeTarget(userId: string): Promise<number> {
  await connectDB();
  const doc = await User.findById(userId).select('monthlyIncomeTarget').exec();
  return doc?.monthlyIncomeTarget ?? 0;
}

export async function setMonthlyIncomeTarget(
  userId: string,
  monthlyIncomeTarget: number,
): Promise<number> {
  await connectDB();
  const doc = await User.findByIdAndUpdate(
    userId,
    { $set: { monthlyIncomeTarget: Math.max(0, monthlyIncomeTarget) } },
    { new: true },
  ).exec();
  if (!doc) {
    throw new Error('User not found');
  }
  return doc.monthlyIncomeTarget;
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  await connectDB();
  const doc = await User.findById(userId).exec();
  if (!doc) {
    throw new Error('User not found');
  }

  const match = await bcrypt.compare(currentPassword, doc.passwordHash);
  if (!match) {
    throw new Error('Current password is incorrect');
  }

  doc.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await doc.save();
}

/**
 * Creates a reset token and emails it. Returns false if email is not configured.
 * Does not throw when the user is unknown (avoids email enumeration).
 */
export async function requestPasswordReset(email: string): Promise<{ sent: boolean }> {
  if (!isPasswordResetEmailConfigured()) {
    return { sent: false };
  }

  await connectDB();
  const normalized = email.trim().toLowerCase();
  const doc = await User.findOne({ email: normalized }).exec();
  if (!doc) {
    return { sent: true };
  }

  const { token, tokenHash, expiresAt } = createPasswordResetToken();
  doc.passwordResetTokenHash = tokenHash;
  doc.passwordResetExpires = expiresAt;
  await doc.save();

  await sendPasswordResetEmail(doc.email, token);
  return { sent: true };
}

export async function resetPasswordWithToken(
  token: string,
  newPassword: string,
): Promise<void> {
  await connectDB();
  const tokenHash = hashPasswordResetToken(token.trim());
  const doc = await User.findOne({
    passwordResetTokenHash: tokenHash,
    passwordResetExpires: { $gt: new Date() },
  }).exec();

  if (!doc) {
    throw new Error('Invalid or expired reset link. Request a new one.');
  }

  doc.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  doc.passwordResetTokenHash = undefined;
  doc.passwordResetExpires = undefined;
  await doc.save();
}
