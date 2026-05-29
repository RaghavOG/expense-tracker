import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { CreateIncomeSchema } from '@/server/schemas/income.schema';
import { createIncome, listIncome } from '@/server/services/income.service';

export async function GET(request: Request) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const { searchParams } = new URL(request.url);
    const month = searchParams.get('month');
    let from: Date | undefined;
    let to: Date | undefined;

    if (month === 'current') {
      const now = new Date();
      from = new Date(now.getFullYear(), now.getMonth(), 1);
      to = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
    }

    const income = await listIncome(session.userId, { from, to });
    return jsonOk({ income });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load income';
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const body: unknown = await request.json();
    const input = CreateIncomeSchema.parse(body);
    const record = await createIncome(session.userId, input);
    return jsonOk({ income: record }, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to save income';
    return jsonError(message, 500);
  }
}
