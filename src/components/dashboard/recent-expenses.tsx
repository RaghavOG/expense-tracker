import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategoryLabel } from '@/lib/categories';
import { getSessionUser } from '@/lib/auth/server-session';
import { formatCurrency, formatDate } from '@/lib/format';
import { connectDB } from '@/server/db';
import { listExpenses } from '@/server/services/expense.service';

function formatAddedAt(date: Date): string {
  const d = new Date(date);
  const now = new Date();
  const sameDay =
    d.getFullYear() === now.getFullYear() &&
    d.getMonth() === now.getMonth() &&
    d.getDate() === now.getDate();

  if (sameDay) {
    return `Added today ${d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return `Added ${formatDate(d)}`;
}

export async function RecentExpenses() {
  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const expenses = await listExpenses(session.userId, { limit: 5, sortBy: 'added' });

    if (expenses.length === 0) {
      return null;
    }

    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="font-sans text-base font-medium">Recently added</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/expenses">See all</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {expenses.map((exp) => (
            <Link
              key={exp.id}
              href={`/expenses/${exp.id}/edit`}
              className="block rounded-md border border-hairline p-3 transition-colors active:bg-card"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{formatCurrency(exp.totalAmount)}</span>
                <Badge variant="secondary" className="text-xs">
                  {getCategoryLabel(exp.category)}
                </Badge>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                {exp.paidBy} · Expense {formatDate(exp.expenseDate)}
              </p>
              <p className="text-[11px] text-muted-foreground">{formatAddedAt(exp.addedAt)}</p>
            </Link>
          ))}
        </CardContent>
      </Card>
    );
  } catch {
    return null;
  }
}
