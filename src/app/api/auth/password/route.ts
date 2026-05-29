import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { ChangePasswordSchema } from '@/server/schemas/auth.schema';
import { changePassword } from '@/server/services/user.service';

export async function PATCH(request: Request) {
  const session = await getApiSession();
  if (!session) {
    return unauthorizedResponse();
  }

  try {
    const body: unknown = await request.json();
    const input = ChangePasswordSchema.parse(body);
    await changePassword(session.userId, input.currentPassword, input.newPassword);
    return jsonOk({ changed: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Password change failed';
    const status =
      message.includes('incorrect') || message.includes('Current password') ? 401 : 500;
    return jsonError(message, status);
  }
}
