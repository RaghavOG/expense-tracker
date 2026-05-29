import { getApiSession, unauthorizedResponse } from '@/lib/auth/api-session';
import { expensesToCsv } from '@/lib/export-csv';
import { jsonError } from '@/lib/api-response';
import { listExpenses } from '@/server/services/expense.service';

export async function GET(request: Request) {
  try {
    const session = await getApiSession();
    if (!session) return unauthorizedResponse();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category') ?? undefined;
    const search = searchParams.get('q') ?? undefined;

    const expenses = await listExpenses(session.userId, { category, search, limit: 1000 });
    const csv = expensesToCsv(expenses);
    const filename = `expenses-${new Date().toISOString().slice(0, 10)}.csv`;

    return new Response(csv, {
      status: 200,
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Content-Disposition': `attachment; filename="${filename}"`,
      },
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Export failed';
    return jsonError(message, 500);
  }
}
