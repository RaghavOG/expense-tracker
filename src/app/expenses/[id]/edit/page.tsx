import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExpenseForm } from '@/components/expenses/expense-form';
import { PageHeader } from '@/components/layout/page-header';
import { getSessionUser } from '@/lib/auth/server-session';
import { getExpenseById } from '@/server/services/expense.service';

export const metadata: Metadata = { title: 'Edit expense' };

type PageProps = { params: Promise<{ id: string }> };

export default async function EditExpensePage({ params }: PageProps) {
  const { id } = await params;
  const session = await getSessionUser();
  if (!session) notFound();

  // Not wrapped in try/catch: a database outage must not look like a missing expense.
  const expense = await getExpenseById(session.userId, id);
  if (!expense) notFound();

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <PageHeader title="Edit expense" />
      <ExpenseForm record={expense} selfName={session.displayName} />
    </div>
  );
}
