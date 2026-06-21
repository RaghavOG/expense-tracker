import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { DEFAULT_USER, EXPENSE_CATEGORIES } from '@/lib/constants';
import { getOpenAIClient, OPENAI_MODEL } from '@/lib/openai';
import type { ExpenseRaw } from '@/types/expense';

const BulkExpenseItemSchema = z.object({
  totalAmount: z.number().positive(),
  category: z.enum(EXPENSE_CATEGORIES),
  paidBy: z.string().min(1),
  splits: z
    .array(
      z.object({
        person: z.string().min(1),
        amount: z.number().nonnegative().optional().nullable(),
      }),
    )
    .min(1),
  note: z.string().optional(),
  expenseDate: z.string().optional(),
});

const BulkParserOutputSchema = z.object({
  expenses: z.array(BulkExpenseItemSchema).min(1).max(100),
});

function extractJson(text: string): string {
  const trimmed = text.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start >= 0 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

function parseExpenseDate(value?: string): Date | undefined {
  if (!value?.trim()) return undefined;
  const d = new Date(value.trim());
  return Number.isNaN(d.getTime()) ? undefined : d;
}

export async function parseBulkExpenseText(
  text: string,
  options?: { defaultPayer?: string },
): Promise<ExpenseRaw[]> {
  const payer = options?.defaultPayer ?? DEFAULT_USER;

  const client = getOpenAIClient();
  const completion = await client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You parse natural language into MULTIPLE expenses. Return ONLY valid JSON:
{ "expenses": [ { totalAmount, category, paidBy, splits, note?, expenseDate? }, ... ] }

Each expense is one transaction. Extract dates when mentioned (YYYY-MM-DD in expenseDate).
If no date for an expense, omit expenseDate (defaults to today).

Categories (exact id):
daily_travel, special_travel, canteen, online_food, offline_food, fruit, gifts, family,
long_term_spend, short_term_daily, meds, rent_home, electricity, misc

Rules:
- One array item per distinct expense/transaction
- splits include all participants; omit amount when equal/unknown
- use "${payer}" for "mine", "me", "I paid"
- Handle lists, bank SMS dumps, bullet points, comma-separated lines
- Max 100 expenses per request`,
      },
      { role: 'user', content: text },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    logAgent('bulk-parser', 'parse', false, 'empty response');
    throw new Error('Empty response from bulk parser');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(content));
  } catch {
    throw new Error('Bulk parser returned invalid JSON');
  }

  const result = BulkParserOutputSchema.safeParse(parsed);
  if (!result.success) {
    const err = result.error.errors.map((e) => e.message).join('; ');
    logAgent('bulk-parser', 'parse', false, err);
    throw new Error(err);
  }

  logAgent('bulk-parser', 'parse', true, `count=${result.data.expenses.length}`);

  return result.data.expenses.map((item) => ({
    totalAmount: item.totalAmount,
    category: item.category,
    paidBy: item.paidBy || payer,
    splits: item.splits,
    note: item.note,
    expenseDate: parseExpenseDate(item.expenseDate),
  }));
}
