import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { InviteContactSchema } from '@/server/schemas/contact.schema';
import { inviteContact } from '@/server/services/contact.service';

export async function POST(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const body: unknown = await request.json();
    const { contactId } = InviteContactSchema.parse(body);
    const contact = await inviteContact(session.userId, contactId, session.displayName);
    return jsonOk({ contact });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Failed to send invite';
    if (message.includes('not configured')) {
      return jsonError(message, 503);
    }
    if (message.includes('not found')) {
      return jsonError(message, 404);
    }
    if (message.includes('email')) {
      return jsonError(message, 400);
    }
    return jsonError(message, 500);
  }
}
