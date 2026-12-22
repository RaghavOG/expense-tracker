import type { Metadata } from 'next';
import { BudgetManager } from '@/components/budgets/budget-manager';
import { PageHeader } from '@/components/layout/page-header';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MonthlyIncomeSettings } from '@/components/settings/monthly-income-settings';

export const metadata: Metadata = { title: 'Budgets' };

export default function BudgetsPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title="Budgets"
        description="Monthly income target and spending limits in ₹."
      />

      <Card>
        <CardHeader>
          <CardTitle className="font-sans text-base font-medium">Monthly income target</CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyIncomeSettings />
        </CardContent>
      </Card>

      <BudgetManager />
    </div>
  );
}
