export const dynamic = 'force-dynamic';

import { BalanceHero } from '@/components/dashboard/balance-hero';
import { BudgetAlerts } from '@/components/dashboard/budget-alerts';
import { ChartsSection } from '@/components/dashboard/charts-section';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { QuickAddStrip } from '@/components/dashboard/quick-add-strip';
import { TransactionFeed } from '@/components/dashboard/transaction-feed';

export default function HomePage() {
  return (
    <div className="space-y-6 pb-2">
      <BalanceHero />
      <QuickAddStrip />
      <TransactionFeed />
      <ChartsSection />
      <BudgetAlerts />
      <InsightsPanel />
    </div>
  );
}
