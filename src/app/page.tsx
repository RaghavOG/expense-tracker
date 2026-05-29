export const dynamic = 'force-dynamic';

import { BudgetAlerts } from '@/components/dashboard/budget-alerts';
import { ChartsSection } from '@/components/dashboard/charts-section';
import { DashboardStats } from '@/components/dashboard/dashboard-stats';
import { InsightsPanel } from '@/components/dashboard/insights-panel';
import { RecentExpenses } from '@/components/dashboard/recent-expenses';

export default function HomePage() {
  return (
    <main className="space-y-6">
      <header className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-sm text-muted-foreground">Your spending at a glance</p>
      </header>
      <DashboardStats />
      <RecentExpenses />
      <BudgetAlerts />
      <ChartsSection />
      <InsightsPanel />
    </main>
  );
}
