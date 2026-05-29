import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { BudgetUpsertSchema } from '@/server/schemas/budget.schema';
import { deleteBudget, listBudgets, upsertBudget } from '@/server/services/budget.service';

export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const budgets = await listBudgets(session.userId);
    return jsonOk(budgets);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to list budgets';
    return jsonError(message, 500);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const parsed = BudgetUpsertSchema.parse(body);
    const budget = await upsertBudget(session.userId, {
      category: parsed.category,
      limitAmount: parsed.limitAmount,
    });
    return jsonOk(budget, 201);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to save budget';
    return jsonError(message, 500);
  }
}

export async function DELETE(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) {
      return jsonError('id is required', 400);
    }

    const removed = await deleteBudget(session.userId, id);
    if (!removed) {
      return jsonError('Budget not found', 404);
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to delete budget';
    return jsonError(message, 500);
  }
}
