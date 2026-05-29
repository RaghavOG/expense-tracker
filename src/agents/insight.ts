import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { getOpenAIClient, OPENAI_MODEL } from '@/lib/openai';
import type { BudgetAlert } from '@/types/budget';
import type { InsightResult, SpendingStats } from '@/types/insights';

const InsightOutputSchema = z.object({
  summary: z.string().min(1).max(500),
  warnings: z.array(z.string().max(200)).max(5),
  trends: z.array(z.string().max(200)).max(5),
});

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) return trimmed.slice(start, end + 1);
  return trimmed;
}

function buildDeterministicFallback(
  stats: SpendingStats,
  budgetAlerts: BudgetAlert[],
): InsightResult {
  const warnings = budgetAlerts
    .filter((a) => a.level !== 'ok')
    .map((a) => a.message);

  const trends: string[] = [];
  if (stats.vsLastMonthPercent !== null) {
    const dir = stats.vsLastMonthPercent >= 0 ? 'up' : 'down';
    trends.push(`Spending is ${dir} ${Math.abs(stats.vsLastMonthPercent)}% vs last month.`);
  }
  if (stats.topCategory) {
    trends.push(`Highest category this month: ${stats.topCategory}.`);
  }

  return {
    summary: `You spent ₹${stats.totalSpent} across ${stats.expenseCount} expenses in ${stats.periodLabel}.`,
    warnings,
    trends,
  };
}

export async function generateInsights(
  stats: SpendingStats,
  budgetAlerts: BudgetAlert[],
): Promise<InsightResult> {
  const fallback = buildDeterministicFallback(stats, budgetAlerts);

  try {
    const client = getOpenAIClient();
    const context = {
      stats,
      budgetAlerts: budgetAlerts.map(({ category, spent, limitAmount, percentUsed, level }) => ({
        category,
        spent,
        limitAmount,
        percentUsed,
        level,
      })),
    };

    const completion = await client.chat.completions.create({
      model: OPENAI_MODEL,
      temperature: 0.3,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You are a personal finance insight assistant. Given JSON spending stats and budget alerts, return ONLY JSON:
{ "summary": string (1-2 sentences), "warnings": string[], "trends": string[] }
Be concise, actionable, and grounded ONLY in the provided data. Do not invent amounts.`,
        },
        { role: 'user', content: JSON.stringify(context) },
      ],
    });

    const content = completion.choices[0]?.message?.content;
    if (!content) return fallback;

    const parsed: unknown = JSON.parse(extractJson(content));
    const result = InsightOutputSchema.safeParse(parsed);
    if (!result.success) {
      logAgent('insight', 'generate', false, 'invalid schema');
      return fallback;
    }

    logAgent('insight', 'generate', true);
    return result.data;
  } catch (e) {
    logAgent('insight', 'generate', false, e instanceof Error ? e.message : 'error');
    return fallback;
  }
}
