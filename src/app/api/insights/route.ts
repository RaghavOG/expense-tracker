import { generateInsights } from '@/agents/insight';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { computeBudgetAlerts } from '@/lib/budgetAlerts';
import { jsonError, jsonOk } from '@/lib/api-response';
import { listBudgets } from '@/server/services/budget.service';
import { getMonthlySpendingStats } from '@/server/services/spending.service';

export async function GET(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const skipAi = searchParams.get('skipAi') === 'true';

    const stats = await getMonthlySpendingStats(session.userId, session.displayName);
    const budgets = await listBudgets(session.userId);
    const budgetAlerts = computeBudgetAlerts(budgets, stats.byCategory, stats.totalSpent);

    const insights = skipAi
      ? {
          summary: `You spent ₹${stats.totalSpent} in ${stats.periodLabel}.`,
          warnings: budgetAlerts.filter((a) => a.level !== 'ok').map((a) => a.message),
          trends: stats.topCategory ? [`Top category: ${stats.topCategory}`] : [],
        }
      : await generateInsights(stats, budgetAlerts);

    return jsonOk({ stats, budgetAlerts, insights });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate insights';
    const status = message.includes('OPENAI') ? 503 : 500;
    return jsonError(message, status);
  }
}
