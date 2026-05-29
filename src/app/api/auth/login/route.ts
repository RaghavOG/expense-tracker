import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { jsonError, jsonOk } from '@/lib/api-response';
import { sessionCookieOptions } from '@/lib/cookie-options';
import { SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session-constants';
import { SESSION_COOKIE, createSessionToken } from '@/lib/auth/session';
import { LoginSchema } from '@/server/schemas/auth.schema';
import { authenticateUser } from '@/server/services/user.service';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { email, password } = LoginSchema.parse(body);

    const user = await authenticateUser(email, password);
    if (!user) {
      logAgent('auth', 'login', false, email);
      return jsonError('Invalid email or password', 401);
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
    });

    const response = jsonOk({ user });
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_MAX_AGE_SECONDS));
    logAgent('auth', 'login', true, user.email);
    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Login failed';
    logAgent('auth', 'login', false, message);
    return jsonError(message, 500);
  }
}
