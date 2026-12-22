import type { Metadata } from 'next';
import { Suspense } from 'react';
import { BalanceHero } from '@/components/dashboard/balance-hero';
import { BudgetAlerts } from '@/components/dashboard/budget-alerts';
import { ChartsSection } from '@/components/dashboard/charts-section';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { TransactionFeed } from '@/components/dashboard/transaction-feed';
import { Landing } from '@/components/marketing/landing';
import { QuickAddBox } from '@/components/quick-add/quick-add-box';
import { getCachedSession } from '@/lib/auth/cached-session';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export const dynamic = 'force-dynamic';

function Skeleton({ className }: { className: string }) {
  return <div className={`animate-pulse rounded-2xl bg-muted ${className}`} aria-hidden />;
}

export default async function HomePage() {
  const session = await getCachedSession();
  if (!session) return <Landing />;

  return (
    <div className="grid grid-cols-1 gap-8 pt-2 lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-12 lg:pt-0">
      <div className="space-y-8">
        <Suspense fallback={<Skeleton className="h-52" />}>
          <BalanceHero />
        </Suspense>
        <section aria-label="Add an expense">
          <QuickAddBox />
        </section>
        <Suspense fallback={<Skeleton className="h-64" />}>
          <TransactionFeed />
        </Suspense>
      </div>
      <div className="space-y-5">
        <Suspense fallback={<Skeleton className="h-48" />}>
          <ChartsSection />
        </Suspense>
        <Suspense fallback={null}>
          <BudgetAlerts />
        </Suspense>
        <InsightsPanel />
      </div>
    </div>
  );
}
