import { BudgetManager } from '@/components/budgets/budget-manager';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { MonthlyIncomeSettings } from '@/components/settings/monthly-income-settings';

export default function BudgetsPage() {
  return (
    <main className="space-y-4">
      <header>
        <h1 className="text-2xl font-bold tracking-tight">Budgets</h1>
        <p className="text-sm text-muted-foreground">Monthly income target & spending limits (₹)</p>
      </header>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Monthly income target</CardTitle>
        </CardHeader>
        <CardContent>
          <MonthlyIncomeSettings />
        </CardContent>
      </Card>

      <BudgetManager />
    </main>
  );
}
