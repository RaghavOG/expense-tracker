import { getCategoryLabel } from '@/lib/categories';
import type { BudgetAlert, BudgetRecord } from '@/types/budget';

function labelFor(category: string): string {
  return category === 'all' ? 'All spending' : getCategoryLabel(category);
}

const WARNING_THRESHOLD = 0.8;

export function computeBudgetAlerts(
  budgets: BudgetRecord[],
  spentByCategory: Record<string, number>,
  totalSpent: number,
): BudgetAlert[] {
  const alerts: BudgetAlert[] = [];

  for (const budget of budgets) {
    const spent =
      budget.category === 'all'
        ? totalSpent
        : Math.round((spentByCategory[budget.category] ?? 0) * 100) / 100;

    const percentUsed =
      budget.limitAmount > 0 ? Math.round((spent / budget.limitAmount) * 1000) / 10 : 0;

    let level: BudgetAlert['level'] = 'ok';
    const name = labelFor(budget.category);
    let message = `${name}: ${percentUsed}% of monthly budget used`;

    if (percentUsed >= 100) {
      level = 'exceeded';
      message = `${name}: over budget by ₹${Math.round((spent - budget.limitAmount) * 100) / 100}`;
    } else if (percentUsed >= WARNING_THRESHOLD * 100) {
      level = 'warning';
      message = `${name}: ${percentUsed}% used — approaching limit`;
    }

    alerts.push({
      category: budget.category,
      limitAmount: budget.limitAmount,
      spent,
      percentUsed,
      level,
      message,
    });
  }

  return alerts.sort((a, b) => {
    const order = { exceeded: 0, warning: 1, ok: 2 };
    return order[a.level] - order[b.level];
  });
}
