import type { Metadata } from 'next';
import { ExpenseList } from '@/components/expenses/expense-list';
import { PageHeader } from '@/components/layout/page-header';

export const metadata: Metadata = { title: 'Expenses' };

export default function ExpensesPage() {
  return (
    <div className="space-y-5">
      <PageHeader
        title="Expenses"
        description="Tap one to edit it."
      />
      <ExpenseList />
    </div>
  );
}
