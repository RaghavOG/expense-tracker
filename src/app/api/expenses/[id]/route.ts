import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { ExpenseRawSchema } from '@/server/schemas/expense.schema';
import {
  deleteExpense,
  getExpenseById,
  updateExpense,
} from '@/server/services/expense.service';

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { id } = await context.params;
    const expense = await getExpenseById(session.userId, id);
    if (!expense) {
      return jsonError('Expense not found', 404);
    }
    return jsonOk(expense);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to get expense';
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = ExpenseRawSchema.parse(body);
    const expense = await updateExpense(session.userId, id, parsed, {
      displayName: session.displayName,
    });
    return jsonOk(expense);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to update expense';
    const status = message.includes('not found') ? 404 : 500;
    return jsonError(message, status);
  }
}

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { id } = await context.params;
    const removed = await deleteExpense(session.userId, id);
    if (!removed) {
      return jsonError('Expense not found', 404);
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete expense';
    return jsonError(message, 500);
  }
}
