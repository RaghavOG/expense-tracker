import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { getSessionUser } from '@/lib/auth/server-session';
import { formatCurrency } from '@/lib/format';
import { connectDB } from '@/server/db';
import { listExpenses, sumUserShare } from '@/server/services/expense.service';

function startOfDay(d: Date): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function startOfMonth(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export async function DashboardStats() {
  let daily = 0;
  let monthly = 0;
  let count = 0;
  let dbError: string | null = null;

  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) return null;

    const now = new Date();
    const todayExpenses = await listExpenses(session.userId, { from: startOfDay(now) });
    const monthExpenses = await listExpenses(session.userId, { from: startOfMonth(now) });
    const all = await listExpenses(session.userId);

    daily = sumUserShare(todayExpenses, session.displayName);
    monthly = sumUserShare(monthExpenses, session.displayName);
    count = all.length;
  } catch (e) {
    dbError = e instanceof Error ? e.message : 'Database unavailable';
  }

  return (
    <div className="space-y-4">
      {dbError && (
        <Card className="border-destructive/50">
          <CardContent className="p-4 text-sm text-destructive">
            {dbError}. Add MONGODB_URI to .env, start MongoDB, then restart npm run dev.
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Today</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(daily)}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">This month</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(monthly)}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="flex items-center justify-between p-4">
          <div>
            <p className="text-sm text-muted-foreground">Total expenses</p>
            <p className="text-xl font-semibold">{count}</p>
          </div>
          <Button asChild>
            <Link href="/add">Add expense</Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
