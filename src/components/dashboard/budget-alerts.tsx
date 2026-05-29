import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { computeBudgetAlerts } from '@/lib/budgetAlerts';
import { getCategoryLabel } from '@/lib/categories';
import { getSessionUser } from '@/lib/auth/server-session';
import { formatCurrency } from '@/lib/format';
import { connectDB } from '@/server/db';
import { listBudgets } from '@/server/services/budget.service';
import { getMonthlySpendingStats } from '@/server/services/spending.service';

export async function BudgetAlerts() {
  let alerts: Awaited<ReturnType<typeof computeBudgetAlerts>> = [];
  let hasBudgets = false;
  let error: string | null = null;

  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const stats = await getMonthlySpendingStats(session.userId, session.displayName);
    const budgets = await listBudgets(session.userId);
    hasBudgets = budgets.length > 0;
    alerts = computeBudgetAlerts(budgets, stats.byCategory, stats.totalSpent);
  } catch (e) {
    error = e instanceof Error ? e.message : 'Could not load budgets';
  }

  if (error) return null;

  if (!hasBudgets) {
    return (
      <Card>
        <CardContent className="flex items-center justify-between gap-2 p-4">
          <p className="text-sm text-muted-foreground">Set monthly budgets to get alerts</p>
          <Button asChild size="sm" variant="outline">
            <Link href="/budgets">Budgets</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  const critical = alerts.filter((a) => a.level !== 'ok');

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Budget status</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {critical.length === 0 ? (
          <p className="text-sm text-muted-foreground">All budgets on track this month</p>
        ) : (
          <ul className="space-y-2">
            {critical.map((a) => (
              <li key={a.category} className="flex items-start justify-between gap-2 text-sm">
                <span>{a.message}</span>
                <Badge variant={a.level === 'exceeded' ? 'destructive' : 'secondary'}>
                  {a.percentUsed}%
                </Badge>
              </li>
            ))}
          </ul>
        )}
        <ul className="space-y-1 border-t pt-2">
          {alerts.map((a) => (
            <li key={`row-${a.category}`} className="flex justify-between text-xs text-muted-foreground">
              <span>{a.category === 'all' ? 'All spending' : getCategoryLabel(a.category)}</span>
              <span>
                {formatCurrency(a.spent)} / {formatCurrency(a.limitAmount)}
              </span>
            </li>
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}
