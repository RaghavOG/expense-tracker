export const dynamic = 'force-dynamic';

import { SpendingGraphs } from '@/components/charts/spending-graphs';
import { getSessionUser } from '@/lib/auth/server-session';
import { connectDB } from '@/server/db';
import { getChartPayload } from '@/server/services/spending.service';
import type { ChartPayload } from '@/types/chart';

const emptyChartData: ChartPayload = {
  periodLabel: '',
  totalSpent: 0,
  byCategory: [],
  byGroup: [],
  daily: [],
};

export default async function ChartsPage() {
  let initialData: ChartPayload = emptyChartData;

  try {
    await connectDB();
    const session = await getSessionUser();
    if (session) {
      initialData = await getChartPayload(session.userId, session.displayName, 14);
    }
  } catch {
    /* client may refetch */
  }

  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Charts</h1>
        <p className="text-sm text-muted-foreground">Your spending visualized</p>
      </header>
      <SpendingGraphs initialData={initialData} />
    </main>
  );
}
