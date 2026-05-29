import { jsonError, jsonOk } from '@/lib/api-response';
import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { deleteIncome } from '@/server/services/income.service';

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } },
) {
  const session = await getApiSession();
  if (!session) return unauthorizedResponse();

  try {
    const removed = await deleteIncome(session.userId, params.id);
    if (!removed) {
      return jsonError('Income not found', 404);
    }
    return jsonOk({ deleted: true });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Delete failed';
    return jsonError(message, 500);
  }
}
