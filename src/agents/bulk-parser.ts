import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import {
  normalizeBulkAiPayload,
  parseBulkLines,
  parseExpenseDate,
} from '@/lib/bulk-parse-normalize';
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

function toExpenseRaws(
  items: z.infer<typeof BulkExpenseItemSchema>[],
  payer: string,
): ExpenseRaw[] {
  return items.map((item) => ({
    totalAmount: item.totalAmount,
    category: item.category,
    paidBy: item.paidBy || payer,
    splits: item.splits,
    note: item.note,
    expenseDate: parseExpenseDate(item.expenseDate),
  }));
}

function validateNormalized(
  normalized: { expenses: unknown[] },
): z.infer<typeof BulkParserOutputSchema> | null {
  const result = BulkParserOutputSchema.safeParse(normalized);
  return result.success ? result.data : null;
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
{
  "expenses": [
    {
      "totalAmount": 300,
      "category": "online_food",
      "paidBy": "${payer}",
      "splits": [{ "person": "${payer}" }],
      "note": "Subway order",
      "expenseDate": "2026-06-17"
    }
  ]
}

Each expense is one transaction. Use YYYY-MM-DD for expenseDate when a date appears in the line.

Categories (exact id):
daily_travel, special_travel, canteen, online_food, offline_food, fruit, gifts, family,
long_term_spend, short_term_daily, meds, rent_home, electricity, misc

Merchant hints:
- zepto, swiggy, zomato, toing, blinkit → online_food
- subway (delivery) → online_food
- apple earbuds, appliances → long_term_spend

Rules:
- One array item per line / transaction
- splits MUST be objects like { "person": "Name" }, NEVER plain strings
- totalAmount must be a number, not a string
- paidBy defaults to "${payer}"
- Max 100 expenses`,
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
    logAgent('bulk-parser', 'parse', false, 'invalid json — using line parser');
    return parseBulkLines(text, payer);
  }

  const normalized = normalizeBulkAiPayload(parsed, payer);
  if (normalized) {
    const validated = validateNormalized(normalized);
    if (validated) {
      logAgent('bulk-parser', 'parse', true, `count=${validated.expenses.length}`);
      return toExpenseRaws(validated.expenses, payer);
    }
  }

  const lineFallback = parseBulkLines(text, payer);
  if (lineFallback.length > 0) {
    logAgent('bulk-parser', 'parse', true, `line-fallback count=${lineFallback.length}`);
    return lineFallback;
  }

  const result = BulkParserOutputSchema.safeParse(parsed);
  if (!result.success) {
    const err = result.error.errors.map((e) => e.message).join('; ');
    logAgent('bulk-parser', 'parse', false, err);
    throw new Error(
      'Could not parse expenses. Try one expense per line with amount and date, e.g. "17 Jun Subway 300 rs".',
    );
  }

  logAgent('bulk-parser', 'parse', true, `count=${result.data.expenses.length}`);
  return toExpenseRaws(result.data.expenses, payer);
}
