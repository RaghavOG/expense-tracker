import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { endOfMonth, startOfMonth } from '@/lib/expense-dates';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { MonthlyIncomeTargetSchema } from '@/server/schemas/income-budget.schema';
import { listIncome, sumIncome } from '@/server/services/income.service';
import {
  getMonthlyIncomeTarget,
  setMonthlyIncomeTarget,
} from '@/server/services/user.service';

export async function GET() {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const target = await getMonthlyIncomeTarget(session.userId);
    const now = new Date();
    const monthIncome = await listIncome(session.userId, {
      from: startOfMonth(now),
      to: endOfMonth(now),
      limit: 0,
    });
    const earnedThisMonth = sumIncome(monthIncome);

    return jsonOk({
      monthlyIncomeTarget: target,
      earnedThisMonth,
      remaining: Math.max(0, Math.round((target - earnedThisMonth) * 100) / 100),
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load';
    return jsonError(message, 500);
  }
}

export async function PATCH(request: Request) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const body: unknown = await request.json();
    const { monthlyIncomeTarget } = MonthlyIncomeTargetSchema.parse(body);
    const target = await setMonthlyIncomeTarget(session.userId, monthlyIncomeTarget);
    return jsonOk({ monthlyIncomeTarget: target });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Update failed';
    return jsonError(message, 500);
  }
}
