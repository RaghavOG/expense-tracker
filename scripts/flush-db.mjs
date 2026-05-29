/**
 * Wipe MongoDB data for this app.
 *
 * Usage:
 *   npm run db:flush -- --confirm
 *   npm run db:flush -- --confirm --keep-users
 *
 * Requires MONGODB_URI (or MONGODB_URL / DATABASE_URL) in .env
 */
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

const root = path.resolve(import.meta.dirname, '..');
const APP_COLLECTIONS = ['users', 'expenses', 'budgets', 'contacts', 'incomes', 'settlements'];

function loadEnvFile() {
  const envPath = path.join(root, '.env');
  if (!fs.existsSync(envPath)) return;

  const text = fs.readFileSync(envPath, 'utf8');
  for (const line of text.split('\n')) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eq = trimmed.indexOf('=');
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function getMongoUri() {
  return (
    process.env.MONGODB_URI?.trim() ||
    process.env.MONGODB_URL?.trim() ||
    process.env.DATABASE_URL?.trim() ||
    ''
  );
}

function maskUri(uri) {
  try {
    const u = new URL(uri);
    if (u.password) u.password = '***';
    return u.toString();
  } catch {
    return uri.replace(/:([^@/]+)@/, ':***@');
  }
}

async function main() {
  const args = process.argv.slice(2);
  const confirmed = args.includes('--confirm');
  const keepUsers = args.includes('--keep-users');

  if (!confirmed) {
    console.error('This deletes data in MongoDB. Re-run with --confirm:\n');
    console.error('  npm run db:flush -- --confirm');
    console.error('  npm run db:flush -- --confirm --keep-users   (expenses + budgets only)');
    process.exit(1);
  }

  loadEnvFile();
  const uri = getMongoUri();
  if (!uri) {
    console.error('Missing MONGODB_URI in .env');
    process.exit(1);
  }

  console.log('Connecting to', maskUri(uri));
  await mongoose.connect(uri, { bufferCommands: false });

  const db = mongoose.connection.db;
  const dbName = db.databaseName;
  const existing = await db.listCollections().toArray();
  const names = existing.map((c) => c.name);

  const targets = keepUsers
    ? APP_COLLECTIONS.filter((n) => n !== 'users')
    : APP_COLLECTIONS.filter((n) => names.includes(n));

  if (targets.length === 0) {
    console.log(`Database "${dbName}" has no app collections to clear.`);
    await mongoose.disconnect();
    return;
  }

  console.log(`Database: ${dbName}`);
  console.log('Clearing collections:', targets.join(', '));

  for (const name of targets) {
    const result = await db.collection(name).deleteMany({});
    console.log(`  ${name}: deleted ${result.deletedCount} document(s)`);
  }

  console.log('Done.');
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
