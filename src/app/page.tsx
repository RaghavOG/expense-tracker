export const dynamic = 'force-dynamic';

import { Suspense } from 'react';
import { BalanceHero } from '@/components/dashboard/balance-hero';
import { BudgetAlerts } from '@/components/dashboard/budget-alerts';
import { ChartsSection } from '@/components/dashboard/charts-section';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { QuickAddStrip } from '@/components/dashboard/quick-add-strip';
import { TransactionFeed } from '@/components/dashboard/transaction-feed';

function BelowFoldFallback() {
  return <div className="h-32 animate-pulse rounded-2xl bg-muted/50" aria-hidden />;
}

export default function HomePage() {
  return (
    <div className="space-y-6 pb-2">
      <BalanceHero />
      <QuickAddStrip />
      <TransactionFeed />
      <Suspense fallback={<BelowFoldFallback />}>
        <ChartsSection />
      </Suspense>
      <Suspense fallback={null}>
        <BudgetAlerts />
      </Suspense>
      <Suspense fallback={null}>
        <InsightsPanel />
      </Suspense>
    </div>
  );
}
