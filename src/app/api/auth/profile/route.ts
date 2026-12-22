import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session-constants';
import { SESSION_COOKIE, createSessionToken } from '@/lib/auth/session';
import { sessionCookieOptions } from '@/lib/cookie-options';
import { UpdateProfileSchema } from '@/server/schemas/auth.schema';
import { updateProfile } from '@/server/services/user.service';

export async function PATCH(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) {
      return unauthorizedResponse();
    }

    const body: unknown = await request.json();
    const parsed = UpdateProfileSchema.parse(body);
    const user = await updateProfile(session.userId, {
      displayName: parsed.displayName,
      upiId: parsed.upiId,
      upiQrDataUrl: parsed.upiQrDataUrl,
    });

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
    });

    const response = jsonOk({ user });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_MAX_AGE_SECONDS));
    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Update failed';
    return jsonError(message, message.includes('already has this name') ? 409 : 500);
  }
}
