import { SpendingGraphsPreview } from '@/components/charts/spending-graphs-preview';
import { getSessionUser } from '@/lib/auth/server-session';
import { connectDB } from '@/server/db';
import { getChartPayload } from '@/server/services/spending.service';

export async function ChartsSection() {
  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const data = await getChartPayload(session.userId, session.displayName, 14);
    return <SpendingGraphsPreview data={data} />;
  } catch {
    return null;
  }
}
