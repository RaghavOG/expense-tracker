import { notFound } from 'next/navigation';
import { ExpenseStepperForm } from '@/components/expenses/expense-stepper-form';
import { getSessionUser } from '@/lib/auth/server-session';
import { connectDB } from '@/server/db';
import { getExpenseById } from '@/server/services/expense.service';

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function EditExpensePage({ params }: PageProps) {
  const { id } = await params;

  try {
    await connectDB();
    const session = await getSessionUser();
    if (!session) {
      notFound();
    }

    const expense = await getExpenseById(session.userId, id);
    if (!expense) {
      notFound();
    }

    return (
      <main className="space-y-4">
        <header>
          <h1 className="text-2xl font-bold tracking-tight">Edit expense</h1>
          <p className="text-sm text-muted-foreground">Update amount, category, or splits</p>
        </header>
        <ExpenseStepperForm
          expenseId={id}
          initialRecord={expense}
          defaultDisplayName={session.displayName}
        />
      </main>
    );
  } catch {
    notFound();
  }
}
