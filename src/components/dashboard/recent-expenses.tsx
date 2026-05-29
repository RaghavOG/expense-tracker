import Link from 'next/link';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getCategoryLabel } from '@/lib/categories';
import { getSessionUser } from '@/lib/auth/server-session';
import { formatCurrency, formatDate } from '@/lib/format';
import { connectDB } from '@/server/db';
import { listExpenses } from '@/server/services/expense.service';

export async function RecentExpenses() {
  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const expenses = await listExpenses(session.userId, { limit: 5 });

    if (expenses.length === 0) {
      return null;
    }

    return (
      <Card>
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-base">Recent</CardTitle>
          <Button asChild variant="ghost" size="sm">
            <Link href="/expenses">See all</Link>
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {expenses.map((exp) => (
            <Link
              key={exp.id}
              href={`/expenses/${exp.id}/edit`}
              className="block rounded-md border p-3 hover:bg-muted/50 transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{formatCurrency(exp.totalAmount)}</span>
                <Badge variant="secondary" className="text-xs">
                  {getCategoryLabel(exp.category)}
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {exp.paidBy} · {formatDate(exp.createdAt)}
              </p>
            </Link>
          ))}
        </CardContent>
      </Card>
    );
  } catch {
    return null;
  }
}
