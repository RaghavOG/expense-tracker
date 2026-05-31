import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { ForgotPasswordSchema } from '@/server/schemas/auth.schema';
import { requestPasswordReset } from '@/server/services/user.service';

const GENERIC_MESSAGE =
  'If an account exists for that email, we sent a reset link. Check your inbox.';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { email } = ForgotPasswordSchema.parse(body);
    const { sent } = await requestPasswordReset(email);

    if (!sent) {
      return jsonError(
        'Password reset email is not configured. Set GMAIL_MAIL_ID and GMAIL_APP_PASSWORD in .env',
        503,
      );
    }

    return jsonOk({ message: GENERIC_MESSAGE });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Request failed';
    return jsonError(message, 500);
  }
}
