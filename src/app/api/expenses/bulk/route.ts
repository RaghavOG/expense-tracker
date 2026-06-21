import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { csvToExpenses } from '@/lib/import-csv';
import { resolveSplits } from '@/lib/splitResolver';
import { ExpenseRawSchema } from '@/server/schemas/expense.schema';
import { createExpensesBulk } from '@/server/services/expense.service';

const BulkBodySchema = z.object({
  expenses: z.array(ExpenseRawSchema).min(1).max(100),
});

const CsvBodySchema = z.object({
  csv: z.string().min(1).max(500_000),
});

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();

    let expenses;
    if (typeof body === 'object' && body !== null && 'csv' in body) {
      const { csv } = CsvBodySchema.parse(body);
      expenses = csvToExpenses(csv);
    } else {
      ({ expenses } = BulkBodySchema.parse(body));
    }

    const result = await createExpensesBulk(session.userId, expenses, {
      displayName: session.displayName,
    });

    return jsonOk(
      {
        created: result.created,
        errors: result.errors,
        count: result.created.length,
      },
      result.created.length > 0 ? 201 : 400,
    );
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to import expenses';
    return jsonError(message, 400);
  }
}

/** Preview CSV without saving */
export async function PUT(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const { csv } = CsvBodySchema.parse(body);
    const raws = csvToExpenses(csv);
    const previews = raws.map((raw) => resolveSplits(raw));

    return jsonOk({ raws, previews });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to parse CSV';
    return jsonError(message, 400);
  }
}
