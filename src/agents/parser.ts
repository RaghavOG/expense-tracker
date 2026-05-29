import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { DEFAULT_USER, EXPENSE_CATEGORIES } from '@/lib/constants';
import { getOpenAIClient, OPENAI_MODEL } from '@/lib/openai';
import type { ExpenseRaw } from '@/types/expense';

const ParserOutputSchema = z.object({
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

export async function parseExpenseText(
  text: string,
  options?: { defaultPayer?: string },
): Promise<ExpenseRaw> {
  const payer = options?.defaultPayer ?? DEFAULT_USER;

  const client = getOpenAIClient();
  const completion = await client.chat.completions.create({
    model: OPENAI_MODEL,
    temperature: 0.1,
    response_format: { type: 'json_object' },
    messages: [
      {
        role: 'system',
        content: `You parse natural language into expense JSON. Return ONLY valid JSON with keys:
totalAmount (number), category (exact id from list below), paidBy (string, default "${payer}"),
splits (array of { person, amount? }), note (optional).

Categories (use exact id):
- daily_travel: metro, bus, auto, daily commute
- special_travel: trips, flights, outstation
- canteen: office/college canteen
- online_food: swiggy, zomato, food delivery apps
- offline_food: restaurant, dine-in, groceries cooked meals
- fruit: fruits
- gifts: presents
- family: family expenses
- long_term_spend: investments, appliances, big purchases
- short_term_daily: toiletries, small daily needs
- meds: medicine, pharmacy, doctor
- rent_home: house rent
- electricity: power bill
- misc: anything else

Rules: splits include all participants; omit amount when equal/unknown;
use "${payer}" for "mine", "me", "I paid".`,
      },
      { role: 'user', content: text },
    ],
  });

  const content = completion.choices[0]?.message?.content;
  if (!content) {
    logAgent('parser', 'parse', false, 'empty response');
    throw new Error('Empty response from parser');
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(extractJson(content));
  } catch {
    throw new Error('Parser returned invalid JSON');
  }

  const result = ParserOutputSchema.safeParse(parsed);
  if (!result.success) {
    const err = result.error.errors.map((e) => e.message).join('; ');
    logAgent('parser', 'parse', false, err);
    throw new Error(err);
  }

  logAgent('parser', 'parse', true, `amount=${result.data.totalAmount}`);
  return {
    ...result.data,
    paidBy: result.data.paidBy || payer,
  };
}
