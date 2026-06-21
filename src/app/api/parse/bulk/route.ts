import { z } from 'zod';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { orchestrateBulkImport } from '@/agents/bulk-orchestrator';
import { jsonError, jsonOk } from '@/lib/api-response';

const BulkParseBodySchema = z.object({
  text: z.string().min(1).max(12000),
});

export async function POST(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const body: unknown = await request.json();
    const { text } = BulkParseBodySchema.parse(body);

    const result = await orchestrateBulkImport(
      session.userId,
      text,
      session.displayName,
    );

    return jsonOk(result);
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to parse expenses';
    const status = message.includes('OPENAI') ? 503 : 400;
    return jsonError(message, status);
  }
}
