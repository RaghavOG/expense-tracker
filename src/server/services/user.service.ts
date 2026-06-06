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
import { User, type IUser } from '@/server/models/user.model';
import type { CategorySpendSetting } from '@/types/category-spend';

const SALT_ROUNDS = 10;

export type UserPublic = {
  id: string;
  email: string;
  displayName: string;
};

function toPublic(doc: IUser): UserPublic {
  return {
    id: doc._id.toString(),
    email: doc.email,
    displayName: doc.displayName,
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
  await connectDB();
  const doc = await User.findByIdAndUpdate(
    userId,
    { displayName: displayName.trim() },
    { new: true },
  ).exec();
  if (!doc) {
    throw new Error('User not found');
  }
  return toPublic(doc);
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
