import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { jsonError, jsonOk } from '@/lib/api-response';
import { getChartPayload } from '@/server/services/spending.service';

export async function GET(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const daysParam = searchParams.get('days');
    const days = daysParam ? Math.min(90, Math.max(7, parseInt(daysParam, 10) || 14)) : 14;

    const data = await getChartPayload(session.userId, session.displayName, days);
    return jsonOk(data);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to load chart data';
    return jsonError(message, 500);
  }
}
