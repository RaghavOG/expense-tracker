import Link from 'next/link';
import { RankedBars } from '@/components/charts/ranked-bars';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import type { ChartPayload } from '@/types/chart';

/** Where this month's money went; links to the full charts page. */
export function SpendingGraphsPreview({ data }: { data: ChartPayload }) {
  if (data.totalSpent <= 0) return null;

  return (
    <Card>
      <CardHeader className="flex-row items-baseline justify-between space-y-0">
        <CardTitle>Where it went</CardTitle>
        <Link href="/charts" className="text-sm font-semibold text-primary">
          Charts
        </Link>
      </CardHeader>
      <CardContent>
        <RankedBars
          total={data.totalSpent}
          items={data.byCategory.slice(0, 5).map((c) => ({ ...c, key: c.category }))}
        />
      </CardContent>
    </Card>
  );
}
