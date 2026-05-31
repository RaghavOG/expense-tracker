export const dynamic = 'force-dynamic';

import { BudgetAlerts } from '@/components/dashboard/budget-alerts';
import { ChartsSection } from '@/components/dashboard/charts-section';
import { DashboardStats } from '@/components/dashboard/dashboard-stats';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { RecentExpenses } from '@/components/dashboard/recent-expenses';
import { PageHeader } from '@/components/layout/page-header';

export default function HomePage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Dashboard"
        description="Spending, income, and net balance this month."
        badge="Overview"
      />
      <DashboardStats />
      <RecentExpenses />
      <BudgetAlerts />
      <ChartsSection />
      <InsightsPanel />
    </div>
  );
}
