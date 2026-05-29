import bcrypt from 'bcryptjs';
import { connectDB } from '@/server/db';
import { User, type IUser } from '@/server/models/user.model';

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
