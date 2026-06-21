import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { parseBulkExpenseText } from '@/agents/bulk-parser';
import { jsonError, jsonOk } from '@/lib/api-response';
import { resolveSplits } from '@/lib/splitResolver';

const BulkParseBodySchema = z.object({
  text: z.string().min(1).max(12000),
});

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const { text } = BulkParseBodySchema.parse(body);

    const raws = await parseBulkExpenseText(text, { defaultPayer: session.displayName });
    const previews = raws.map((raw) => resolveSplits(raw));

    return jsonOk({ raws, previews });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to parse expenses';
    const status = message.includes('OPENAI') ? 503 : 400;
    return jsonError(message, status);
  }
}
