import { connectDB } from '@/server/db';
import mongoose from 'mongoose';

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
    checks.mongodb = e instanceof Error ? e.message : 'error';
  }

  const healthy = checks.mongodb === 'connected';
  return Response.json(
    { ok: healthy, checks, timestamp: new Date().toISOString() },
    { status: healthy ? 200 : 503 },
  );
}
