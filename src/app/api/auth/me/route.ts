import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { findUserById } from '@/server/services/user.service';

export async function GET() {
  try {
    const session = await getApiSession();
    if (!session) {
      return unauthorizedResponse();
    }

    const user = await findUserById(session.userId);
    if (!user) {
      return jsonError('User not found', 404);
    }

    return jsonOk({
      user: {
        userId: user.id,
        id: user.id,
        email: user.email,
        displayName: user.displayName,
        upiId: user.upiId,
        upiQrDataUrl: user.upiQrDataUrl,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load user';
    return jsonError(message, 500);
  }
}
