import { SpendingGraphsPreview } from '@/components/charts/spending-graphs-preview';
import { getCachedSession } from '@/lib/auth/cached-session';
import { getChartPayload } from '@/server/services/spending.service';

export async function ChartsSection() {
  try {
    const session = await getCachedSession();
    if (!session) return null;

    const data = await getChartPayload(session.userId, session.displayName, 14);
    return <SpendingGraphsPreview data={data} />;
  } catch {
    return null;
  }
}
