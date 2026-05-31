import { z } from 'zod';
import { jsonError, jsonOk } from '@/lib/api-response';
import { ResetPasswordSchema } from '@/server/schemas/auth.schema';
import { resetPasswordWithToken } from '@/server/services/user.service';

export async function POST(request: Request) {
  try {
    const body: unknown = await request.json();
    const { token, newPassword } = ResetPasswordSchema.parse(body);
    await resetPasswordWithToken(token, newPassword);
    return jsonOk({ reset: true });
  } catch (err) {
    if (err instanceof z.ZodError) {
      return jsonError(err.errors.map((e) => e.message).join('; '), 400);
    }
    const message = err instanceof Error ? err.message : 'Reset failed';
    const status = message.includes('Invalid or expired') ? 400 : 500;
    return jsonError(message, status);
  }
}
