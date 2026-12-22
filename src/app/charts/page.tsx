import type { Metadata } from 'next';
import { SpendingGraphs } from '@/components/charts/spending-graphs';
import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/server-session';
import { connectDB } from '@/server/db';
import { getChartPayload } from '@/server/services/spending.service';
import type { ChartPayload } from '@/types/chart';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Charts' };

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
    <div className="space-y-5">
      <PageHeader title="Charts" description="Your own share of spending, day by day and by category." />
      <SpendingGraphs initialData={initialData} />
    </div>
  );
}
