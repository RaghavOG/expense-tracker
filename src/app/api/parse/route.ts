import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { parseExpenseText } from '@/agents/parser';
import { jsonError, jsonOk } from '@/lib/api-response';
import { resolveSplits } from '@/lib/splitResolver';

const ParseBodySchema = z.object({
  text: z.string().min(1).max(2000),
});

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const { text } = ParseBodySchema.parse(body);

    const raw = await parseExpenseText(text, { defaultPayer: session.displayName });
    const preview = resolveSplits(raw);

    return jsonOk({ raw, preview });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to parse expense';
    const status = message.includes('OPENAI') ? 503 : 400;
    return jsonError(message, status);
  }
}
