import { z } from 'zod';
import { logAgent } from '@/lib/agent-log';
import { jsonError, jsonOk } from '@/lib/api-response';
import { sessionCookieOptions } from '@/lib/cookie-options';
import { SESSION_MAX_AGE_SECONDS } from '@/lib/auth/session-constants';
import { SESSION_COOKIE, createSessionToken } from '@/lib/auth/session';
import { RegisterSchema } from '@/server/schemas/auth.schema';
import { registerUser } from '@/server/services/user.service';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const input = RegisterSchema.parse(body);

    const user = await registerUser(input);

    const token = await createSessionToken({
      userId: user.id,
      email: user.email,
      displayName: user.displayName,
    });

    const response = jsonOk({ user }, 201);
    response.cookies.set(SESSION_COOKIE, token, sessionCookieOptions(SESSION_MAX_AGE_SECONDS));
    logAgent('auth', 'register', true, user.email);
    return response;
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Registration failed';
    logAgent('auth', 'register', false, message);
    const status = message.includes('already exists') ? 409 : 500;
    return jsonError(message, status);
  }
}
