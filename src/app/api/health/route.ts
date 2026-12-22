import { connectDB } from '@/server/db';
import mongoose from 'mongoose';

/** Without this Next.js runs the check once at build time and serves that answer forever. */
export const dynamic = 'force-dynamic';

export async function GET() {
  const checks: Record<string, string> = {
    app: 'ok',
    mongodb: 'unknown',
    openai: process.env.OPENAI_API_KEY ? 'configured' : 'missing',
  };

  try {
    await connectDB();
    checks.mongodb =
      mongoose.connection.readyState === 1 ? 'connected' : 'disconnected';
  } catch (e) {
    // Public endpoint: driver messages can name the database host, so keep them in the logs.
    console.error('[health] mongodb', e);
    checks.mongodb = 'error';
  }

  const healthy = checks.mongodb === 'connected';
  return Response.json(
    { ok: healthy, checks, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 },
  );
}
