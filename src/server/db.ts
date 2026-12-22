import mongoose from 'mongoose';
import { getMongoUri } from '@/lib/env';

interface MongooseCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

declare global {
  // eslint-disable-next-line no-var
  var mongooseCache: MongooseCache | undefined;
}

const cached: MongooseCache = global.mongooseCache ?? { conn: null, promise: null };
global.mongooseCache = cached;

const CONNECT_OPTIONS = {
  bufferCommands: false,
  maxPoolSize: 10,
  minPoolSize: 2,
  serverSelectionTimeoutMS: 4000,
  socketTimeoutMS: 45000,
  /** Faster local dev when IPv6 resolution is slow */
  family: 4,
} as const;

export async function connectDB(): Promise<typeof mongoose> {
  const uri = getMongoUri();
  if (!uri) {
    throw new Error(
      'MongoDB URI missing. Add MONGODB_URI=mongodb://127.0.0.1:27017/expense-tracker to .env and restart the dev server.',
    );
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, CONNECT_OPTIONS);
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    // Forget a failed attempt, otherwise every later request on this instance fails too.
    cached.promise = null;
    throw err;
  }
  return cached.conn;
}

/** Warm connection at server boot — avoids cold-start delay on first request. */
export function warmDbConnection(): void {
  connectDB().catch(() => undefined);
}
