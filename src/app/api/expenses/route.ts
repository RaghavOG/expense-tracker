import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { ExpenseRawSchema } from '@/server/schemas/expense.schema';
import { createExpense, listExpenses } from '@/server/services/expense.service';

export async function GET(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') ?? undefined;
    const search = searchParams.get('q') ?? undefined;
    const fromParam = searchParams.get('from');
    const toParam = searchParams.get('to');

    const sortParam = searchParams.get('sort');
    const sortBy = sortParam === 'expenseDate' ? 'expenseDate' : 'added';

    const limit = Math.min(2000, Math.max(1, Number(searchParams.get('limit')) || 200));

    const expenses = await listExpenses(session.userId, {
      category,
      search,
      from: fromParam ? new Date(fromParam) : undefined,
      to: toParam ? new Date(toParam) : undefined,
      sortBy,
      limit,
    });

    return jsonOk(expenses);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list expenses';
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const parsed = ExpenseRawSchema.parse(body);
    const expense = await createExpense(session.userId, parsed, {
      displayName: session.displayName,
    });
    return jsonOk(expense, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to create expense';
    const status = message.includes('Duplicate') ? 409 : 500;
    return jsonError(message, status);
  }
}
